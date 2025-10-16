import { Logger } from '@nestjs/common'

export const formatErrorMessages = (messages: string[] | string) => {
  if (Array.isArray(messages)) {
    return messages.join(', ')
  }
  if (typeof messages === 'string' && messages.length) {
    return messages
  }
  if (typeof messages === 'object') {
    return JSON.stringify(messages)
  }
  return 'Unknown error occurred'
}

export const getErrorMessage = (error) => {
  let errorMessage = ''
  if (error?.message) {
    errorMessage = error.message
  } else if (error?.response?.data) {
    errorMessage = error.response.data.message
  } else if (error?.response?.data?.issue?.[0]?.diagnostics) {
    errorMessage = error.response.data.issue[0].diagnostics
  } else if (error?.response?.message) {
    errorMessage = error.response.message
  }
  errorMessage = formatErrorMessages(errorMessage)
  return errorMessage
}

export const logErrorMessage = (error, logger: Logger, loggerName: string, additionalProps: object = {}) => {
  const errorMessage = getErrorMessage(error)
  logger.error(error)
  logger.error({ errorMessage, ...additionalProps }, loggerName)
}
