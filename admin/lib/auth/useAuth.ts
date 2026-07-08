'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { authApi } from '@/lib/api/authApi';
import {
  clearAuthCookies,
  getRefreshToken,
  getStoredUser,
  setAuthCookies,
  setStoredUser,
} from '@/lib/auth/cookies';
import type { AuthUser } from '@/types';

export function useAuth() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser<AuthUser>());
  const [loading] = useState(false);

  const login = useCallback(async (email: string, password: string) => {
    const data = await authApi.login(email, password);
    if (data.user.role !== 'admin') {
      throw new Error('Admin access required');
    }
    setAuthCookies(data.accessToken, data.refreshToken);
    setStoredUser(data.user);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = getRefreshToken();
    try {
      if (refreshToken) await authApi.logout(refreshToken);
    } catch {
      // ignore
    }
    clearAuthCookies();
    setUser(null);
    router.replace('/login');
  }, [router]);

  return { user, loading, login, logout };
}
