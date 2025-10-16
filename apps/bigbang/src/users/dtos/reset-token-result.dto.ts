import { User } from '../user.entity'

export interface ResetTokenResultDto {
  user: User
  token: string
  tokenExpiresAt: string
}
