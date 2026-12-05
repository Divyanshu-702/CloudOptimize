import { Request, Response, NextFunction } from 'express';

/**
 * Global Express Error Handling Middleware
 * Catches any unhandled errors in route handlers and formats consistent JSON error responses.
 */
export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
) {
  console.error('[API Error]:', err);

  const statusCode = err.status || err.statusCode || 500;
  const message = err.message || 'An unexpected internal server error occurred';

  res.status(statusCode).json({
    success: false,
    message,
    errors: err.errors || [err.message || 'Internal server error'],
    ...(process.env.NODE_ENV !== 'production' ? { stack: err.stack } : {}),
  });
}
