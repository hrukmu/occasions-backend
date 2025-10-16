import { Logger } from 'typeorm'
import { Logger as NestJSLogger } from '@nestjs/common'
import { getEnv, getLogName } from '@app/helpers'

export class TypeOrmCustomLogger implements Logger {
  private readonly logger = new NestJSLogger(TypeOrmCustomLogger.name)
  private currentDate = new Date()
  private isDevelopment = getEnv() === 'development'

  logQuery() {}

  logQueryError(error: string, query: string, parameters?: any[]) {
    this.logger.error(error)
    this.logger.error(
      {
        type: 'query-error',
        query: query,
        error: error,
        parameters: this.removeSensitiveValuesFromParams(parameters),
        time: this.currentDate.toISOString(),
      },
      getLogName()
    )
  }

  logQuerySlow(time: number, query: string, parameters?: any[]): any {
    this.logger.log(
      {
        type: 'query-slow',
        query: query,
        queryTime: time,
        parameters: this.removeSensitiveValuesFromParams(parameters),
        time: this.currentDate.toISOString(),
      },
      getLogName()
    )
  }

  logSchemaBuild(message: string) {
    if (this.isDevelopment)
      this.logger.log(
        {
          type: 'schema-build',
          message: message,
          time: this.currentDate.toISOString(),
        },
        getLogName()
      )
  }

  logMigration(message: string) {
    if (this.isDevelopment)
      this.logger.log(
        {
          type: 'migration',
          message: message,
          time: this.currentDate.toISOString(),
        },
        getLogName()
      )
  }

  log(level: 'log' | 'info' | 'warn', message: any) {
    if (this.isDevelopment)
      this.logger.log(
        {
          level: level,
          message: message,
          time: this.currentDate.toISOString(),
        },
        getLogName()
      )
  }

  removeSensitiveValuesFromParams(values: string[]) {
    // Regular expression to match email addresses
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g
    // Replace if detect sha256 hash in the parameter list
    const hashRegex =
      /\b[A-Fa-f0-9]{32,}\b|\b[A-Fa-f0-9]{40,}\b|\b[A-Fa-f0-9]{64,}\b|\$2[aby]\$[0-9]{2}\$.{53,}\b|\$argon2(?:id|d)\$v=19\$[a-zA-Z0-9/+]{22}\$[a-zA-Z0-9/+]{43,}\b/g

    return values?.map((value) => {
      // Check if the value is a string and matches the desired pattern
      if (typeof value === 'string' && (emailRegex.test(value) || hashRegex.test(value))) {
        // Replace the string value with a placeholder
        return '*****'
      }
      // If the value is a string but doesn't match the pattern, return it unchanged
      else if (typeof value === 'string') {
        return value
      }
      // If the value is an array or another non-string type, return it unchanged
      else {
        return value
      }
    })
  }
}
