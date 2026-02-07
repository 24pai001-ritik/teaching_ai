import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'

interface AuthState {
  token: string | null
  student: { id: string; email: string; name: string } | null
  isAuthenticated: boolean
  setAuth: (token: string, student: { id: string; email: string; name: string }) => void
  logout: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      student: null,
      isAuthenticated: false,
      setAuth: (token, student) => set({ token, student, isAuthenticated: true }),
      logout: () => set({ token: null, student: null, isAuthenticated: false }),
    }),
    {
      name: 'auth-storage',
      storage: typeof window !== 'undefined' ? createJSONStorage(() => localStorage) : undefined,
    }
  )
)

