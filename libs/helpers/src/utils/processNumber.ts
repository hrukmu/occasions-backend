export const validateNumeric = (val: unknown): boolean => {
  if (!val && val !== 0) {
    return false
  }
  if (typeof val === 'object' || Array.isArray(val)) {
    return null
  }
  if (Buffer.isBuffer(val)) {
    return false
  }
  if (typeof val === 'string') {
    val = val.trim()
  }
  return typeof val === 'number' || !isNaN(Number(val))
}

type ProcessedVal = string | number

export const processNumber = (value: string): ProcessedVal => {
  if (validateNumeric(value)) {
    return Number(value)
  }
  return value
}

export const turnStringIntoNumbersArray = (str: string): ProcessedVal[] => {
  if (!str) {
    return []
  }
  const numbersArray = str
    .trim()
    .split(',')
    .map((piece: string) => {
      // @todo replace it with replaceAll() & upgrade the ecmascript to ES2021
      const pieceWithoutSquareBracket = piece.replace(/\[/, '').replace(/\]/, '')
      return processNumber(pieceWithoutSquareBracket)
    })
  return numbersArray
}

export const processStringArrayArgs = (input: string | number[]): ProcessedVal[] => {
  if (!input) {
    return []
  }
  if (typeof input === 'string') {
    return turnStringIntoNumbersArray(input)
  }
  return input
}

export const roundToDecimals = (num, places) => {
  return +(Math.round(+(num + 'e+' + places)) + 'e-' + places)
}
