import { BadRequestException } from '@nestjs/common'
import { randomBytes, scrypt as _scrypt } from 'crypto'
import { promisify } from 'util'
import * as crypto from 'crypto'

const scrypt = promisify(_scrypt)

export const hashPassword = async (password: string): Promise<string> => {
  const salt = randomBytes(8).toString('hex')
  const hash = (await scrypt(password, salt, 32)) as Buffer
  return salt + '.' + hash.toString('hex')
}

export const hashAuthCode = async (authCode: string): Promise<string> => {
  const salt = randomBytes(8).toString('hex')
  const hash = (await scrypt(authCode, salt, 32)) as Buffer
  return salt + '.' + hash.toString('hex')
}

export const validatePassword = async (encryptedPassowrd: string, providedPassword: string): Promise<boolean> => {
  const [salt, storedHash] = encryptedPassowrd.split('.')
  const hash = (await scrypt(providedPassword, salt, 32)) as Buffer
  return storedHash === hash.toString('hex')
}

export const validateAuthCode = async (encryptedCode: string, providedCode: string): Promise<boolean> => {
  const [salt, storedHash] = encryptedCode.split('.')
  const hash = (await scrypt(providedCode, salt, 32)) as Buffer
  return storedHash === hash.toString('hex')
}

export const createPasswordRecoveryToken = (): string => {
  return randomBytes(20).toString('hex')
}

export const generateVerificationCode = (): string => {
  return randomBytes(3).toString('hex')
}

export const checkPasswordRequirements = (password: string): void => {
  if (password.length < 5) {
    throw new BadRequestException('Password is too short')
  }
}

export const decryptData = (encryptedData: string, key: string): string => {
  const [iv, encryptedText] = encryptedData.split(':')
  const decipher = crypto.createDecipheriv('aes-256-cbc', Buffer.from(key, 'base64'), Buffer.from(iv, 'base64'))
  let decryptedData = decipher.update(encryptedText, 'base64', 'utf8')
  decryptedData += decipher.final('utf8')
  return decryptedData
}
