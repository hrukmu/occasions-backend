import { SerializedUser } from '../role.types'

export interface SessionDataDto {
  passport?: {
    user?: SerializedUser
  }
  cookie?: any
  [key: string]: any // Allow unknown additional properties without losing type-safety for the known ones.
}
