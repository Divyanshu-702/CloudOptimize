import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User, UserRole } from '../types';
import {
  authService,
  userService,
  setAccessToken,
  clearAccessToken,
  setUnauthorizedHandler,
} from '../services/api';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (
    email: string,
    pass: string,
    rememberMe?: boolean
  ) => Promise<{ success: boolean; error?: string }>;
  register: (data: {
    name: string;
    email: string;
    pass: string;
    org: string;
    role: UserRole;
  }) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  requestPasswordReset: (
    email: string
  ) => Promise<{ success: boolean; message?: string; error?: string }>;
  updateProfile: (
    updatedData: Partial<User> & { newPassword?: string }
  ) => Promise<{ success: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function formatUser(rawUser: any): User {
  return {
    ...rawUser,
    role: (rawUser.role.charAt(0).toUpperCase() + rawUser.role.slice(1).toLowerCase()) as UserRole,
    status: rawUser.status === 'ACTIVE' ? 'Active' : 'Deactivated',
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const handleUnauthorized = useCallback(() => {
    clearAccessToken();
    setUser(null);
  }, []);

  useEffect(() => {
    // Scrub any legacy localStorage auth keys so tokens are never persisted in Web Storage
    try {
      localStorage.removeItem('cloudoptimize_token');
      localStorage.removeItem('cloudoptimize_user');
    } catch {
      // Ignore storage access errors in restricted iframe contexts
    }

    setUnauthorizedHandler(handleUnauthorized);

    // Probe server-verified HttpOnly session cookie if present
    authService
      .getMe()
      .then((res) => {
        if (res.data?.success && res.data?.data?.user) {
          setUser(formatUser(res.data.data.user));
        }
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => {
        setLoading(false);
      });

    return () => {
      setUnauthorizedHandler(null);
    };
  }, [handleUnauthorized]);

  const login = async (email: string, pass: string, rememberMe = false) => {
    try {
      const res = await authService.login({ email, password: pass, rememberMe });
      if (res.data?.success && res.data?.data?.user) {
        const { token, user: rawUser } = res.data.data;
        // Store JWT exclusively in JS memory; server also issues HttpOnly cookie
        setAccessToken(token);
        setUser(formatUser(rawUser));
        return { success: true };
      }
      return { success: false, error: res.data?.message || 'Unable to sign in.' };
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Invalid email or password.';
      return { success: false, error: msg };
    }
  };

  const register = async (data: {
    name: string;
    email: string;
    pass: string;
    org: string;
    role: UserRole;
  }) => {
    try {
      const res = await authService.register({
        name: data.name,
        email: data.email,
        password: data.pass,
        organization: data.org,
        role: data.role.toUpperCase(),
      });
      if (res.data?.success && res.data?.data?.user) {
        const { token, user: rawUser } = res.data.data;
        setAccessToken(token);
        setUser(formatUser(rawUser));
        return { success: true };
      }
      return { success: false, error: res.data?.message || 'Registration failed.' };
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Registration failed.';
      return { success: false, error: msg };
    }
  };

  const logout = async () => {
    clearAccessToken();
    setUser(null);
    try {
      await authService.logout();
    } catch {
      // Session already cleared locally
    }
  };

  const requestPasswordReset = async (email: string) => {
    try {
      const res = await authService.forgotPassword(email);
      if (res.data?.success) {
        return { success: true, message: res.data.message };
      }
      return { success: false, error: res.data?.message || 'Could not send reset instructions.' };
    } catch (err: any) {
      return {
        success: false,
        error: err.response?.data?.message || 'Could not send reset instructions.',
      };
    }
  };

  const updateProfile = async (updatedData: Partial<User> & { newPassword?: string }) => {
    try {
      const res = await userService.updateProfile(updatedData);
      if (res.data?.success && res.data?.data) {
        setUser(formatUser(res.data.data));
        return { success: true };
      }
      return { success: false, error: res.data?.message };
    } catch (err: any) {
      return { success: false, error: err.response?.data?.message || err.message };
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        loading,
        login,
        register,
        logout,
        requestPasswordReset,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
