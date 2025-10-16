export interface ForgotPasswordEmailDto {
  appName: string
  appSupportEmail: string
  firstName: string
  lastName: string
  displayName: string
  email: string
  id: number
  resetPasswordToken: string
  resetPasswordTokenExpiresAt: string // ISO string
}
