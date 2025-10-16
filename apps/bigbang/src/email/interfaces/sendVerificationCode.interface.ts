export interface SendVerificationCodeDto {
  appName: string
  appSupportEmail: string
  firstName: string
  lastName: string
  displayName: string
  email: string
  id: number
  authCode: string
  authCodeExpiresAt: Date
}
