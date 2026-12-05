import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { database } from '../db/database';
import {
  generateToken,
  setSessionCookie,
  clearSessionCookie,
  AuthRequest,
} from '../middleware/auth';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const register = async (req: Request, res: Response) => {
  try {
    const { name, email, password, confirmPassword, organization, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and password are required',
        errors: ['Missing required fields'],
      });
    }

    if (typeof email !== 'string' || !EMAIL_PATTERN.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address',
        errors: ['Invalid email format'],
      });
    }

    if (confirmPassword && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Passwords do not match',
        errors: ['Password confirmation mismatch'],
      });
    }

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long',
        errors: ['Password too short'],
      });
    }

    const existing = database.users.findByEmail(email.trim());
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A user with this email address already exists',
        errors: ['Email already registered'],
      });
    }

    const salt = bcrypt.genSaltSync(10);
    const hashedPassword = bcrypt.hashSync(password, salt);

    const newUser = database.users.create({
      name: String(name).trim(),
      email: email.trim().toLowerCase(),
      password: hashedPassword,
      role:
        role && ['ADMIN', 'MANAGER', 'USER', 'VIEWER'].includes(String(role).toUpperCase())
          ? (String(role).toUpperCase() as 'ADMIN' | 'MANAGER' | 'USER' | 'VIEWER')
          : 'USER',
      organization: organization ? String(organization).trim() : 'OptiSched-X Enterprise',
      status: 'ACTIVE',
      lastLogin: new Date().toISOString(),
    });

    database.activityLogs.create({
      vmName: 'System Auth',
      action: 'User Registered',
      user: `${newUser.name} (${newUser.role})`,
      status: 'SUCCESS',
      details: `New account created for ${newUser.email}`,
    });

    const token = generateToken(newUser, false);
    setSessionCookie(res, token, false);

    const { password: _, ...userSafe } = newUser;
    return res.status(201).json({
      success: true,
      message: 'Account registered successfully',
      data: {
        token,
        user: userSafe,
      },
    });
  } catch (err: any) {
    console.error('Registration error:', err);
    return res.status(500).json({
      success: false,
      message: 'Internal server error during registration',
      errors: ['Unexpected server error'],
    });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password, rememberMe } = req.body;

    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required',
        errors: ['Missing credentials'],
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = database.users.findByEmail(normalizedEmail);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
        errors: ['Authentication failed'],
      });
    }

    if (user.status === 'DEACTIVATED') {
      return res.status(403).json({
        success: false,
        message: 'Account has been deactivated. Please contact an administrator.',
        errors: ['Account deactivated'],
      });
    }

    const isValid = bcrypt.compareSync(password, user.password);
    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
        errors: ['Authentication failed'],
      });
    }

    database.users.update(user.id, { lastLogin: new Date().toISOString() });

    database.activityLogs.create({
      vmName: 'System Auth',
      action: 'User Login',
      user: `${user.name} (${user.role})`,
      status: 'SUCCESS',
      details: `Authenticated session started for ${user.email}`,
    });

    const persistSession = Boolean(rememberMe);
    const token = generateToken(user, persistSession);
    setSessionCookie(res, token, persistSession);

    const { password: _, ...userSafe } = user;

    return res.json({
      success: true,
      message: 'Signed in successfully',
      data: {
        token,
        user: userSafe,
      },
    });
  } catch (err: any) {
    console.error('Login error:', err);
    return res.status(500).json({
      success: false,
      message: 'Internal server error during login',
      errors: ['Unexpected server error'],
    });
  }
};

export const logout = async (_req: Request, res: Response) => {
  clearSessionCookie(res);
  return res.json({
    success: true,
    message: 'Signed out successfully',
  });
};

export const forgotPassword = async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (typeof email !== 'string' || !EMAIL_PATTERN.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = database.users.findByEmail(normalizedEmail);

    // Log audit trail internally without exposing account existence to the client
    if (user) {
      database.activityLogs.create({
        vmName: 'System Auth',
        action: 'Password Reset Requested',
        user: `${user.name} (${user.role})`,
        status: 'SUCCESS',
        details: `Password recovery link queued for ${user.email}`,
      });
    }

    return res.json({
      success: true,
      message:
        'If an account exists for that email address, password reset instructions have been sent.',
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    return res.status(500).json({
      success: false,
      message: 'Unable to process password reset request right now.',
    });
  }
};

export const getMe = async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Not authenticated' });
  }

  const { password: _, ...userSafe } = req.user;
  return res.json({
    success: true,
    data: { user: userSafe },
  });
};
