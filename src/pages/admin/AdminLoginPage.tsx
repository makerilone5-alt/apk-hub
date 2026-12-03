import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Lock, Mail, Smartphone } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { Button } from '../../components/ui/Button';

export function AdminLoginPage() {
  const { isAuthenticated, loading: authLoading, loginWithCredentials } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [authLoading, isAuthenticated, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Email and password are required.');
      return;
    }
    setSubmitting(true);
    try {
      await loginWithCredentials(email.trim(), password);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid credentials. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-page-bg p-lg md:p-xl">
      <main className="w-full max-w-[420px] bg-surface border border-border rounded-xl p-lg md:p-xl shadow-[0_2px_12px_rgba(0,0,0,0.07)] flex flex-col gap-lg">
        <div className="flex flex-col items-center text-center gap-sm">
          <p className="text-center font-body text-body-sm text-text-secondary">
          Sign in with your administrator email and password. Google Drive can be connected securely after login.
        </p>

        <div className="text-center pt-sm border-t border-border-subtle">
          <Link to="/" className="font-label text-label-sm text-text-secondary hover:text-primary">
            ← Back to Uakasha APK Hub
          </Link>
        </div>
      </main>
    </div>
  );
}
