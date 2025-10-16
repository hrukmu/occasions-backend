import { CanActivate, ExecutionContext, Logger, mixin, Type } from '@nestjs/common'
import * as jwt from 'jsonwebtoken'
import { checkIfUserHasRequiredRole, logErrorMessage, validateUserHasAccessToAllOrgs } from '@app/helpers'
import { RequestWithUser, Role, SerializedUser } from './role.types'
import { decryptData } from './password'

const validateUserHasAccessToAllOrgsNoError = (user: SerializedUser, orgIds: number[], logger?: Logger) => {
  try {
    validateUserHasAccessToAllOrgs(user, orgIds, logger)
    return true
  } catch (error) {
    logErrorMessage(error, logger, 'validateUserHasAccessToAllOrgsNoError', { user, orgIds })
    return false
  }
}

export const RoleAndOrgsGuard = (requiredRole: Role): Type<CanActivate> => {
  class RoleAndOrgsGuardMixin {
    private readonly logger = new Logger(RoleAndOrgsGuardMixin.name)

    canActivate(context: ExecutionContext): boolean {
      const isAuthenticated = context.switchToHttp().getRequest().isAuthenticated()
      if (!isAuthenticated) {
        return false
      }

      const reqObj = context.switchToHttp().getRequest<RequestWithUser>()
      const { user, method, body, query } = reqObj

      let requestOrgIds = user.orgIds
      // if there are org ids in the query parameters, we will use those
      if (query.orgIds && query.orgIds.length && typeof query.orgIds === 'string') {
        const queryOrgIdsStrs = query.orgIds.split(',')
        const queryOrgIds = queryOrgIdsStrs.map((str) => parseInt(str))
        requestOrgIds = queryOrgIds
      } else if (!reqObj.headers?.['content-type']?.includes('multipart/form-data')) {
        // if method is POST and there are orgIds in the body we will use those
        if (method === 'POST' && body?.orgIds && Array.isArray(body.orgIds)) {
          requestOrgIds = body.orgIds
        }
        // if method is PATCH and there are orgIds in the body we will use those
        if (method === 'PATCH' && body?.orgIds && Array.isArray(body.orgIds)) {
          requestOrgIds = body.orgIds
        }
      }
      const isRoleValid = checkIfUserHasRequiredRole(requiredRole, user.role)
      const areOrgsValid = validateUserHasAccessToAllOrgsNoError(user, requestOrgIds, this.logger)

      if (!isRoleValid) {
        this.logger.error({
          user,
          requiredRole,
          method: 'canActivate',
          guardType: 'RoleAndOrgsGuard',
          isRoleValid,
          requestOrgIds,
          errorMessage: 'role is invalid',
        })
      }

      if (!areOrgsValid) {
        this.logger.error({
          user,
          requiredRole,
          method: 'canActivate',
          guardType: 'RoleAndOrgsGuard',
          isRoleValid,
          requestOrgIds,
          errorMessage: 'orgs are invalid',
        })
      }
      return isRoleValid && areOrgsValid
    }
  }

  return mixin(RoleAndOrgsGuardMixin)
}

export const RoleGuard = (requiredRole: Role): Type<CanActivate> => {
  class RoleGuardMixin {
    private readonly logger = new Logger(RoleGuardMixin.name)

    canActivate(context: ExecutionContext): boolean {
      const isAuthenticated = context.switchToHttp().getRequest().isAuthenticated()
      if (!isAuthenticated) {
        return false
      }

      const { user } = context.switchToHttp().getRequest<RequestWithUser>()
      const isRoleValid = checkIfUserHasRequiredRole(requiredRole, user.role)

      if (!isRoleValid) {
        this.logger.error({
          user,
          requiredRole,
          method: 'canActivate',
          guardType: 'RoleGuard',
          isRoleValid,
          errorMessage: 'role is invalid',
        })
      }

      return isRoleValid
    }
  }

  return mixin(RoleGuardMixin)
}

export const NovaAwsTokenGuard = (): Type<CanActivate> => {
  class NovaAwsTokenGuardMixin {
    private readonly logger = new Logger(NovaAwsTokenGuard.name)

    canActivate(context: ExecutionContext): boolean {
      const request = context.switchToHttp().getRequest()
      const authorizationHeader = request.headers['authorization']

      if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
        this.logger.error({
          method: 'canActivate',
          guardType: 'NovaAwsTokenGuard',
          errorMessage: 'Bearer token not provided in Authorization header',
        })
        return false
      }

      const encryptedToken = authorizationHeader.split(' ')[1]

      try {
        const decryptedToken = decryptData(encryptedToken, process.env.AWS_ETL_JOB_AUTHENTICATION_ENCRYPTION_KEY)
        const decodedToken = jwt.verify(decryptedToken, process.env.AWS_ETL_JOB_AUTHENTICATION_ENCRYPTION_KEY) as { role: Role }

        if (decodedToken.role !== Role.NovaUser) {
          this.logger.error({
            decryptedToken,
            method: 'canActivate',
            guardType: 'NovaAwsTokenGuard',
            errorMessage: 'Invalid role in JWT token',
          })
          return false
        }
      } catch (error) {
        this.logger.error(error)
        this.logger.error({
          encryptedToken,
          method: 'canActivate',
          guardType: 'NovaAwsTokenGuard',
          errorMessage: 'Error verifying JWT token',
          eMessage: error.message,
        })
        return false
      }
      return true
    }
  }
  return mixin(NovaAwsTokenGuardMixin)
}
