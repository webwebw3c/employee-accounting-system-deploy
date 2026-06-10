import { NextFunction, Request, Response } from 'express';

export function asyncHandler<TRequest extends Request>(
  handler: (req: TRequest, res: Response, next: NextFunction) => Promise<unknown>
) {
  return (req: TRequest, res: Response, next: NextFunction) => {
    handler(req, res, next).catch(next);
  };
}
