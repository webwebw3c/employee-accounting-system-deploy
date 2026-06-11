import { Request } from 'express';
import { env } from '../config/env';

export function getPublicAppUrl(req: Request) {
  if (env.publicAppUrl) {
    return env.publicAppUrl.replace(/\/+$/, '');
  }

  const origin = req.get('origin');
  if (origin) {
    return origin.replace(/\/+$/, '');
  }

  const forwardedProtocol = req.get('x-forwarded-proto')?.split(',')[0]?.trim();
  const protocol = forwardedProtocol || req.protocol;
  return `${protocol}://${req.get('host')}`;
}
