import { PassportSerializer } from '@nestjs/passport'
import { Injectable, Logger } from '@nestjs/common'

import { Role, SerializedUser } from '.'
import { getLogName, logErrorMessage } from '@app/helpers'

@Injectable()
export class SessionSerializerUserBase extends PassportSerializer {
  constructor() {
    super()
  }

  private readonly logger = new Logger(SessionSerializerUserBase.name)

  serializeUser(user, done: (err: Error, user: SerializedUser) => void) {
    const orgIds = user.organizations.map(({ id }) => id)
    done(null, { id: user.id, role: user.role as Role, orgIds, isInternal: user.isInternal })
  }

  deserializeUser(serializedUser: SerializedUser, done: (err: Error, user: SerializedUser | boolean) => void) {
    try {
      done(null, serializedUser)
    } catch (e) {
      logErrorMessage(e, this.logger, getLogName(), serializedUser)
      done(null, false)
    }
  }
}
