import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CloudUpload,
  Inbox,
  Download,
  LayoutControl Panel,
  LayoutGrid,
  LogOut,
  Menu,
  Smartphone,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

interface AdminShellProps {
  children: ReactNode;
  activeSection: 'dashboard' | 'upload' | 'manage' | 'requests' | 'settings' | 'downloads';
  mobileTitle?: string;
  mobileBackTo?: string;
  mobileRightAction?: ReactNode;
}

export function AdminShell({
  children,
  activeSection,
  mobileTitle = 'Uakasha Admin',
  mobileBackTo,
  mobileRightAction,
}: AdminShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout Karein = async () => {
    await logout();
    navigate('/');
  };

  const navItems = [
    {
      key: 'dashboard' as const,
      label: 'Control Panel',
      to: '/admin/dashboard',
      icon: LayoutControl Panel,
    },
    {
      key: 'upload' as const,
      label: 'APK Upload Karein',
      to: '/admin/upload',
      icon: CloudUpload,
    },
    {
      key: 'manage' as const,
      label: 'APKs Manage Karein',
      to: '/admin/dashboard#apks',
      icon: LayoutGrid,
    },
    {
      key: 'settings' as const,
      label: 'Website Ki Settings',
      to: '/admin/settings',
      icon: Settings,
    },
    {
      key: 'downloads' as const,
      label: 'Download Karne Walon Ke Naam',
      to: '/admin/downloads',
      icon: Download,
    },
    {
      key: 'requests' as const,
      label: 'Darkhwastein',
      to: '/admin/requests',
      icon: Inbox,
    },
  ];

  const renderNavLinks = (onNavigate?: () => void) => (
    <nav aria-label="Admin Menu" className="flex flex-col gap-xs">
      {navItems.map((item) => {
        const IconComp = item.icon;
        const isActive =
          activeSection === item.key ||
          (item.key === 'manage' && location.pathname.includes('/admin/apk/'));
        return (
          <Link
            key={item.key}
            to={item.to}
            onClick={onNavigate}
            className={`flex items-center gap-sm px-3 py-2.5 rounded-lg font-label text-label-lg transition-colors duration-state-change ${
              isActive
                ? 'bg-primary-soft text-primary'
                : 'text-text-secondary hover:bg-surface-dim hover:text-text-primary'
            }`}
          >
            <IconComp size={20} aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-page-bg">
      {/* Desktop Left Sidebar (240px) */}
      <aside className="hidden lg:flex w-60 shrink-0 min-h-screen sticky top-0 max-h-screen bg-surface border-r border-border p-md flex-col justify-between">
        <div className="flex flex-col gap-lg">
          <Link to="/" className="flex items-center gap-sm px-2 py-1">
            <span className="w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center shrink-0">
              <Smartphone size={18} aria-hidden="true" />
            </span>
            <span className="font-headline text-title-md text-text-primary">
              Uakasha APK Hub
            </span>
          </Link>
          {renderNavLinks()}
        </div>

        <button
          type="button"
          onClick={handleLogout Karein}
          className="flex items-center gap-sm px-3 py-2.5 rounded-lg text-error hover:bg-error-bg font-label text-label-lg transition-colors duration-state-change cursor-pointer"
        >
          <LogOut size={20} aria-hidden="true" />
          <span>Logout Karein</span>
        </button>
      </aside>

      {/* Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 bg-surface border-b border-border px-md py-3 flex items-center justify-between gap-sm">
        <div className="flex items-center gap-sm min-w-0">
          {mobileBackTo ? (
            <Link
              to={mobileBackTo}
              aria-label="Wapas Jayein"
              className="w-9 h-9 rounded-lg border border-border bg-surface hover:bg-surface-dim flex items-center justify-center text-text-primary shrink-0"
            >
              <ArrowLeft size={20} />
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Admin Menu Kholen"
              className="w-9 h-9 rounded-lg border border-border bg-surface hover:bg-surface-dim flex items-center justify-center text-text-primary shrink-0 cursor-pointer"
            >
              <Menu size={20} />
            </button>
          )}
          <span className="font-headline text-title-md text-text-primary truncate">
            {mobileTitle}
          </span>
        </div>

        {mobileRightAction ? (
          mobileRightAction
        ) : (
          <Link
            to="/admin/upload"
            className="px-3 py-1.5 rounded-lg bg-primary text-on-primary font-label text-label-sm shrink-0"
          >
            + Upload Karein
          </Link>
        )}
      </header>

      {/* Mobile Slide-out Drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-text-primary/40"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] min-h-screen bg-surface border-r border-border p-md flex flex-col justify-between z-10">
            <div className="flex flex-col gap-lg">
              <div className="flex items-center justify-between">
                <Link
                  to="/"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-sm"
                >
                  <span className="w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center">
                    <Smartphone size={18} aria-hidden="true" />
                  </span>
                  <span className="font-headline text-title-md text-text-primary">
                    Uakasha APK Hub
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Menu Band Karein"
                  className="text-text-secondary p-1 cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>
              {renderNavLinks(() => setDrawerOpen(false))}
            </div>

            <button
              type="button"
              onClick={handleLogout Karein}
              className="flex items-center gap-sm px-3 py-2.5 rounded-lg text-error hover:bg-error-bg font-label text-label-lg cursor-pointer"
            >
              <LogOut size={20} aria-hidden="true" />
              <span>Logout Karein</span>
            </button>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 min-w-0">{children}</main>
    </div>
  );
}
