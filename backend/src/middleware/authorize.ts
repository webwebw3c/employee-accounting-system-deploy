import { NextFunction, Request, Response } from 'express';

function normalizeRole(role: string) {
  if (role === 'ADMIN') return 'ADMIN';
  if (role === 'EMPLOYEE') return 'EMPLOYEE';
  return 'DIRECTOR';
}

export function authorize(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authorization token is required' });
    }

    if (!allowedRoles.includes(normalizeRole(req.user.role))) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }

    next();
  };
}
