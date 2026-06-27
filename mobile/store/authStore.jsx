import { create } from 'zustand';
import { getAccessToken, saveTokens, clearTokens } from '../lib/storage';
import { getMe } from '../lib/api/userApi';

const useAuthStore = create((set) => ({
  user: null,
  accessToken: null,
  isHydrated: false,

  setAuth: async (user, accessToken, refreshToken) => {
    await saveTokens(accessToken, refreshToken);
    set({ user, accessToken });
  },

  logout: async () => {
    await clearTokens();
    set({ user: null, accessToken: null });
  },

  hydrate: async () => {
    const token = await getAccessToken();
    if (token) {
      set({ accessToken: token, isHydrated: true });
      try {
        const data = await getMe();
        const user = data?.user || data;
        set({ user });
      } catch {
        // token might be expired — interceptor will handle refresh or redirect to login
      }
    } else {
      set({ accessToken: null, isHydrated: true });
    }
  },

  setUser: (user) => set({ user }),
}));

export default useAuthStore;
