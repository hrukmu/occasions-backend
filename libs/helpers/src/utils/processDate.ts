import { BadRequestException } from '@nestjs/common'
import { DateTime } from 'luxon'

export const calculateDateWithOffset = (
  value: string | number,
  operation: 'add' | 'subtract',
  unit: 'days' | 'weeks' | 'months' | 'years' | 'hours' | 'minutes' | 'seconds' = 'days'
): string => {
  const maxDays = 100000
  const numValue = Number(value)

  if (isNaN(numValue) || numValue > maxDays) {
    throw new BadRequestException('Invalid Date Value: The number is too large to process.')
  }

  let date = DateTime.now()

  switch (operation) {
    case 'add':
      date = date.plus({ [unit]: numValue })
      break
    case 'subtract':
      date = date.minus({ [unit]: numValue })
      break
    default:
      throw new BadRequestException('Invalid operation. Use "add" or "subtract".')
  }

  return date.toFormat('yyyy-MM-dd')
}
