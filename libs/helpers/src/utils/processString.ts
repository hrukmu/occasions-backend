import { BadRequestException } from '@nestjs/common'

export const trimStringAndValidateNotEmpty = (value: unknown, propName: string): string => {
  // Handle undefined and null values
  if (value === undefined || value === null) {
    return value as any
  }

  if (typeof value === 'string') {
    const trimmedValue = value.trim()
    if (trimmedValue === "''" || trimmedValue.length === 0) {
      throw new BadRequestException(`${propName} must not be empty`)
    }
    return trimmedValue
  }
  throw new BadRequestException(`${propName} must not be a string`)
}
