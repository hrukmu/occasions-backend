import { Request } from 'express'

export enum Role {
  User = 'user',
  Admin = 'admin',
  Superadmin = 'superadmin',
  NovaUser = 'nova',
}

export const roleHierarchy = ['user', 'admin', 'superadmin', 'nova']

export interface SerializedUser {
  id: number
  role: Role
  orgIds: number[]
  isInternal: boolean
}

export interface RequestWithUser extends Request {
  user: SerializedUser
}
