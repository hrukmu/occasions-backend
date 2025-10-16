import { Role, roleHierarchy, SerializedUser } from '@app/auth'
import { LoggerService, UnauthorizedException } from '@nestjs/common'

/**
 * Validates if a user has the required role based on role hierarchy
 * @param requiredRole - The minimum role required
 * @param userRole - The user's current role (defaults to 'user')
 * @returns true if user has required role or higher, false otherwise
 */
export const checkIfUserHasRequiredRole = (requiredRole: Role, userRole: Role = Role.User): boolean => {
  const requiredRoleIndex = roleHierarchy.indexOf(requiredRole)
  const userRoleIndex = roleHierarchy.indexOf(userRole)

  if (requiredRoleIndex === -1 || userRoleIndex === -1) {
    return false
  }

  return userRoleIndex >= requiredRoleIndex
}

export const validateUserHasAccessToAllOrgs = (modifyingUser: SerializedUser, orgIds: number[], logger?: LoggerService): void => {
  const hasAccessToAllOrgs = orgIds.every((orgId) => modifyingUser.orgIds.includes(orgId))
  if (!hasAccessToAllOrgs) {
    logger?.error(
      { modifyingUser, orgIds, errorMessage: 'User does not have access to all organizations' },
      'validateUserHasAccessToAllOrgs'
    )
    throw new UnauthorizedException('Unable to access all necessary organizations')
  }
}
