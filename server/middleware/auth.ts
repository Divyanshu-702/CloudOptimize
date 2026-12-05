import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { database, UserEntity } from '../db/database';

export type UserRole = 'ADMIN' | 'MANAGER' | 'USER' | 'VIEWER';

export const ROLE_HIERARCHY: Record<UserRole, number> = {
  ADMIN: 4,
  MANAGER: 3,
  USER: 2,
  VIEWER: 1,
};

export const SESSION_COOKIE_NAME = 'optisched_session';

const JWT_SECRET =
  process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0
    ? process.env.JWT_SECRET
    : crypto.randomBytes(32).toString('hex');

export interface AuthRequest extends Request {
  user?: UserEntity;
  token?: string;
}

export interface JwtPayload {
  id: string;
  email: string;
  role: UserRole;
  name: string;
  iat?: number;
  exp?: number;
}

/**
 * Generate a signed JWT token for an authenticated user
 */
export function generateToken(user: UserEntity, rememberMe = false): string {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    },
    JWT_SECRET,
    { expiresIn: rememberMe ? '7d' : '12h' }
  );
}

/**
 * Verify and decode a JWT token string
 */
export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, JWT_SECRET) as JwtPayload;
}

/**
 * Parse a specific cookie value from the raw Cookie header without external dependencies
 */
function readCookie(cookieHeader: string | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

/**
 * Set an HttpOnly, Secure, SameSite=None, Partitioned session cookie directly on the response
 */
export function setSessionCookie(res: Response, token: string, rememberMe: boolean): void {
  const attributes = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'Secure',
    'SameSite=None',
    'Partitioned',
  ];
  if (rememberMe) {
    attributes.push(`Max-Age=${7 * 24 * 60 * 60}`);
  }
  res.setHeader('Set-Cookie', attributes.join('; '));
}

export function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; Secure; SameSite=None; Partitioned; Max-Age=0`
  );
}

/**
 * Authentication Middleware:
 * Accepts either Authorization: Bearer <token> (in-memory client token)
 * or verified HttpOnly session cookie (with CSRF header/origin check on state-changing routes).
 */
export function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  let token: string | null = null;
  let usedCookie = false;

  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else {
    token = readCookie(req.headers.cookie, SESSION_COOKIE_NAME);
    usedCookie = Boolean(token);
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required',
      errors: ['No valid session credentials provided'],
    });
  }

  if (usedCookie && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase())) {
    const requestedWith = req.headers['x-requested-with'];
    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] || req.headers.host) as string | undefined;
    let sameOrigin = false;
    if (origin && host) {
      try {
        sameOrigin = new URL(origin).host === host;
      } catch {
        sameOrigin = false;
      }
    }
    if (requestedWith !== 'XMLHttpRequest' && !sameOrigin) {
      return res.status(403).json({
        success: false,
        message: 'Cross-site request validation failed',
      });
    }
  }

  try {
    const decoded = verifyToken(token);
    const user = database.users.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid session or user not found',
        errors: ['User associated with this session does not exist'],
      });
    }

    if (user.status === 'DEACTIVATED') {
      return res.status(403).json({
        success: false,
        message: 'Account has been deactivated',
        errors: ['Your account has been deactivated. Please contact an administrator.'],
      });
    }

    req.user = user;
    req.token = token;
    next();
  } catch (error: any) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Session has expired',
        errors: ['Authentication session has expired. Please sign in again.'],
      });
    }
    return res.status(401).json({
      success: false,
      message: 'Invalid session token',
      errors: ['Token verification failed'],
    });
  }
}

/**
 * Role-Based Authorization Middleware:
 * Restricts access to users holding one of the specified roles (e.g. ADMIN, MANAGER, USER, VIEWER).
 * Supports both array syntax: requireRole(['ADMIN', 'MANAGER'])
 * and variadic syntax: requireRole('ADMIN', 'MANAGER')
 */
export function requireRole(...rolesOrArray: Array<UserRole | UserRole[]>) {
  const allowedRoles: UserRole[] = rolesOrArray.flat() as UserRole[];

  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
        errors: ['User session must be authenticated to check permissions'],
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access forbidden: Insufficient permissions',
        errors: [
          `Current role '${req.user.role}' lacks required permissions. Allowed roles: ${allowedRoles.join(', ')}`,
        ],
      });
    }

    next();
  };
}

/**
 * Hierarchical Role Authorization Middleware:
 * Grants access to any user meeting or exceeding the minimum role in the hierarchy:
 * ADMIN (4) > MANAGER (3) > USER (2) > VIEWER (1)
 */
export function requireMinRole(minRole: UserRole) {
  const minLevel = ROLE_HIERARCHY[minRole] ?? 1;

  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
        errors: ['User session must be authenticated to check permissions'],
      });
    }

    const userLevel = ROLE_HIERARCHY[req.user.role] ?? 0;

    if (userLevel < minLevel) {
      return res.status(403).json({
        success: false,
        message: 'Access forbidden: Insufficient role privilege',
        errors: [
          `Role '${req.user.role}' does not meet minimum required privilege level '${minRole}'`,
        ],
      });
    }

    next();
  };
}

/** Shortcut middlewares for clean route declarations */
export const requireAdmin = requireRole('ADMIN');
export const requireManager = requireRole('ADMIN', 'MANAGER');
export const requireUser = requireRole('ADMIN', 'MANAGER', 'USER');
export const requireViewer = requireRole('ADMIN', 'MANAGER', 'USER', 'VIEWER');
