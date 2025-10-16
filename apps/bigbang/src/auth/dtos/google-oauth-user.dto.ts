export interface GoogleOAuthUserDto {
  googleId: string
  email: string
  firstName: string
  lastName: string
  displayName: string
  picture?: string
  accessToken: string
}
