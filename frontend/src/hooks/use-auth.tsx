import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { authService, type AuthUser } from '@/services/api';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const readStoredUser = (): AuthUser | null => {
  try {
    const storedUser = localStorage.getItem('authUser');
    return storedUser ? JSON.parse(storedUser) as AuthUser : null;
  } catch {
    localStorage.removeItem('authUser');
    return null;
  }
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(readStoredUser);
  const [token, setToken] = useState(() => localStorage.getItem('authToken'));
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    if (!token) {
      setIsLoading(false);
      setUser(null);
      localStorage.removeItem('authUser');
      return () => {
        active = false;
      };
    }

    authService.getCurrentUser()
      .then((authenticatedUser) => {
        if (!active) return;
        setUser(authenticatedUser);
        localStorage.setItem('authUser', JSON.stringify(authenticatedUser));
      })
      .catch((error: unknown) => {
        if (!active) return;
        if ((error as { response?: { status?: number } }).response?.status === 401) {
          localStorage.removeItem('authToken');
          localStorage.removeItem('authUser');
          setToken(null);
          setUser(null);
        } else {
          console.error('Unable to verify the current user:', error);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

  const saveAuth = (authToken: string, authenticatedUser: AuthUser) => {
    localStorage.setItem('authToken', authToken);
    localStorage.setItem('authUser', JSON.stringify(authenticatedUser));
    setToken(authToken);
    setUser(authenticatedUser);
  };

  const login = async (email: string, password: string) => {
    const result = await authService.login(email, password);
    saveAuth(result.token, result.user);
  };

  const register = async (name: string, email: string, password: string) => {
    const result = await authService.register(name, email, password);
    saveAuth(result.token, result.user);
  };

  const logout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('authUser');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
