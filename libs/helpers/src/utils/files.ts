import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  ListObjectsV2Command,
  HeadObjectCommand,
  GetObjectCommandInput,
} from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { Readable } from 'node:stream'
import { Upload } from '@aws-sdk/lib-storage'
import { getLogName, logErrorMessage } from '@app/helpers'
import { Logger } from '@nestjs/common'
import { BadRequestException, InternalServerErrorException } from '@nestjs/common'

// S3 client singleton
const s3 = new S3Client({
  credentials: {
    accessKeyId: process.env.AWS_IDENTITY_APP_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_IDENTITY_APP_SECRET_ACCESS_KEY,
  },
  region: process.env.AWS_REGION,
})

// Types
interface UploadFileParams {
  privateBucketName: string
  dataBuffer: Buffer
  filename: string
  fileType?: string
}
interface StreamFileToS3Params {
  bucketName: string
  streamData: Readable
  fileKey: string
  fileContentType: string
  logger: Logger
}
interface GetPresignedUrlParams {
  privateBucketName: string
  key: string
  expiresInSeconds?: number
  desiredFilename?: string
}

export async function uploadPrivateFile(params: UploadFileParams, logger: Logger) {
  if (!params.privateBucketName) {
    throw new BadRequestException('Unable to upload private file because the bucket was not specified')
  }
  return uploadFile(params, logger)
}

export function streamS3File({ bucketName, streamData, fileKey, fileContentType, logger }: StreamFileToS3Params) {
  try {
    const parallelUploads3 = new Upload({
      client: s3,
      params: { Bucket: bucketName, Key: fileKey, Body: streamData, ContentType: fileContentType },
      queueSize: 4,
      partSize: 1024 * 1024 * 15,
      leavePartsOnError: false,
    })
    return parallelUploads3.done()
  } catch (e) {
    logErrorMessage(e, logger, getLogName(), { bucketName, streamData, fileKey, fileContentType })
    throw new InternalServerErrorException(e)
  }
}

async function uploadFile(options: UploadFileParams, logger: Logger) {
  const params = {
    Bucket: options.privateBucketName,
    Body: options.dataBuffer,
    Key: options.filename,
    ContentType: options.fileType,
  }

  const putUploadCommand = new PutObjectCommand(params)
  try {
    const response = await s3.send(putUploadCommand)
    if (response.$metadata.httpStatusCode === 200) {
      logger.log({ message: 'File is uploading successfully' })
    }
    return { Key: params.Key }
  } catch (e) {
    logErrorMessage(e, logger, getLogName(), params)
    throw new BadRequestException('Unable to upload file')
  }
}

export async function listObjectsInDirectoryPath(bucketName: string, directoryPath: string, logger: Logger) {
  if (!bucketName) {
    throw new BadRequestException('Unable to list private files because the bucket was not specified')
  }

  const params = {
    Bucket: bucketName,
    Prefix: directoryPath,
  }

  const listObjectsCommand = new ListObjectsV2Command(params)
  try {
    const response = await s3.send(listObjectsCommand)
    const objects = response.Contents || []
    const objectsList = objects.map((object) => {
      if (object.Key) {
        return {
          key: object.Key,
          lastModified: object.LastModified,
          size: object.Size,
        }
      }
    })
    return objectsList
  } catch (e) {
    logErrorMessage(e, logger, getLogName(), params)
    throw new BadRequestException('Unable to list objects in the specified directory')
  }
}

export async function generatePresignedUrl(options: GetPresignedUrlParams, logger: Logger) {
  try {
    if (!options.privateBucketName) {
      throw new BadRequestException('Unable to generate presigned url because the bucket was not specified')
    }
    if (!options.key) {
      return ''
    }

    const commandParams: GetObjectCommandInput = { Bucket: options.privateBucketName, Key: options.key }

    if (options.desiredFilename) {
      commandParams.ResponseContentDisposition = `attachment; filename="${options.desiredFilename}"`
    }

    const objCommand = new GetObjectCommand(commandParams)
    const signedUrl = await getSignedUrl(s3, objCommand, { expiresIn: options.expiresInSeconds || 300 })
    return signedUrl
  } catch (e) {
    logErrorMessage(e, logger, getLogName(), options)
    throw new BadRequestException('Unable to pre-sign url')
  }
}

export async function checkFileExists(privateBucketName: string, key: string, logger: Logger) {
  try {
    if (!privateBucketName) {
      throw new BadRequestException('Unable to generate presigned url because the bucket was not specified')
    }
    if (!key) {
      logger.error({ errorMessage: 'the key was not specified' }, getLogName())
      return false
    }
    const command = new HeadObjectCommand({ Bucket: privateBucketName, Key: key })
    await s3.send(command)
    return true
  } catch (e) {
    if (e.name === 'NotFound') {
      return false
    } else {
      logErrorMessage(e, logger, getLogName(), { privateBucketName, key })
      throw new InternalServerErrorException()
    }
  }
}

export async function removeFile(key: string, bucket: string, logger: Logger) {
  if (!bucket) {
    logger.error({ errorMessage: 'no bucket provided', key, bucket }, getLogName())
    throw new BadRequestException('Unable to remove file because the bucket was not specified')
  }

  if (!key) {
    logger.error({ errorMessage: 'no key provided', key, bucket }, getLogName())
    throw new BadRequestException('Unable to get resource because the key is invalid')
  }

  const deleteCommand = new DeleteObjectCommand({
    Bucket: bucket,
    Key: key,
  })
  try {
    const response = await s3.send(deleteCommand)
    if (response.$metadata.httpStatusCode === 200) {
      logger.log({ message: 'File is removing successfully' })
    }
    return response
  } catch (e) {
    logErrorMessage(e, logger, getLogName(), { bucket, key })
    return ''
  }
}

export async function downloadFileAsBuffer(bucketName: string, filePath: string) {
  const getObjectCommand = new GetObjectCommand({ Bucket: bucketName, Key: filePath })
  const response = await s3.send(getObjectCommand)
  return Buffer.from(await response.Body.transformToByteArray())
}
