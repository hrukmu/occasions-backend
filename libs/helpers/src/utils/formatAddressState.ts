import { usstates } from '@app/helpers'
import { BadRequestException } from '@nestjs/common'

export const formatAddressState = (value: unknown) => {
  if (typeof value === 'string') {
    const formattedValue = value.trim().toUpperCase()
    const usStateFullName = usstates.find((state) => {
      return formattedValue === state.code.toUpperCase() || formattedValue.includes(state.name.toUpperCase())
    })
    if (!usStateFullName) {
      throw new BadRequestException('State / Province not valid')
    }
    return usStateFullName.code
  }
  return value
}
