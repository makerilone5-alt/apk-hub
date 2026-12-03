import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { AdminUser } from '../types';
import { googleSignIn, logoutGoogle, type GoogleDriveUser } from '../services/googleAuthService';
import { getAuthSession, signInWithPassword, signOutAdmin } from '../services/apiService';

interface AuthContextValue {
  user: AdminUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  driveUser: GoogleDriveUser | null;
  driveToken: string | null;
  loginWithCredentials: (email: string, password: string) => Promise<void>;
  connectGoogleDrive: () => Promise<string | null>;
  logout: () => Promise<void>;
}
const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [driveUser, setDriveUser] = useState<GoogleDriveUser | null>(null);
  const [driveToken, setDriveToken] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    getAuthSession()
      .then((res) => { if (mounted) setUser(res.authenticated ? res.user : null); })
      .catch(() => { if (mounted) setUser(null); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, []);

  const loginWithCredentials = useCallback(async (email: string, password: string) => {
    const res = await signInWithPassword(email, password);
    setUser(res.user);
  }, []);

  const connectGoogleDrive = useCallback(async (): Promise<string | null> => {
    const res = await googleSignIn();
    setDriveUser(res.user);
    setDriveToken(res.accessToken);
    return res.accessToken;
  }, []);

  const logout = useCallback(async () => {
    await signOutAdmin();
    await logoutGoogle().catch(() => {});
    setUser(null);
    setDriveUser(null);
    setDriveToken(null);
  }, []);

  return (
    <AuthContext.Provider value={{
      user, loading, isAuthenticated: Boolean(user), driveUser, driveToken,
      loginWithCredentials, connectGoogleDrive, logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
