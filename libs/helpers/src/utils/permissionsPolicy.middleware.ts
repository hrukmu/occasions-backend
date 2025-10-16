import { Injectable, NestMiddleware } from '@nestjs/common'
import { Request, Response, NextFunction } from 'express'

@Injectable()
export class PermissionsPolicyMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    res.setHeader(
      'Permissions-Policy',
      "geolocation 'self'; camera 'self'; microphone 'self'; autoplay 'none'; fullscreen 'self'; sync-xhr 'self'; encrypted-media 'self'"
    )
    next()
  }
}
