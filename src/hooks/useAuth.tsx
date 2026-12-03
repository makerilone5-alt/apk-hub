import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { User } from 'firebase/auth';
import type { AdminUser } from '../types';
import {
  getAuthSession,
  signInWithGoogleToken,
  signInWithPassword,
  signOutAdmin,
} from '../services/apiService';
import {
  getAccessToken,
  googleSignIn,
  initGoogleAuth,
  logoutGoogle,
} from '../services/googleAuthService';

interface AuthContextValue {
  user: AdminUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  driveUser: User | null;
  driveToken: string | null;
  loginWithCredentials: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  connectGoogleDrive: () => Promise<string | null>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [driveUser, setDriveUser] = useState<User | null>(null);
  const [driveToken, setDriveToken] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    getAuthSession()
      .then((res) => {
        if (mounted) {
          setUser(res.authenticated ? res.user : null);
        }
      })
      .catch(() => {
        if (mounted) setUser(null);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    const unsub = initGoogleAuth(
      (gUser, token) => {
        if (mounted) {
          setDriveUser(gUser);
          setDriveToken(token);
        }
      },
      () => {
        if (mounted) {
          setDriveUser(null);
          setDriveToken(getAccessToken());
        }
      },
    );

    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  const loginWithCredentials = useCallback(async (email: string, password: string) => {
    const res = await signInWithPassword(email, password);
    setUser(res.user);
  }, []);

  const loginWithGoogle = useCallback(async () => {
    const res = await googleSignIn();
    if (!res) throw new Error('Google Sign-In did not return credentials.');
    setDriveUser(res.user);
    setDriveToken(res.accessToken);
    const sessionRes = await signInWithGoogleToken(res.accessToken);
    setUser(sessionRes.user);
  }, []);

  const connectGoogleDrive = useCallback(async (): Promise<string | null> => {
    const res = await googleSignIn();
    if (!res) return null;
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
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        driveUser,
        driveToken,
        loginWithCredentials,
        loginWithGoogle,
        connectGoogleDrive,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
