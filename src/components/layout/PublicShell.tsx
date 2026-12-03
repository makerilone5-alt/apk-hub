import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Menu, PlusSquare, ShieldCheck, Smartphone, X } from 'lucide-react';
import { getSiteSettings, type SiteSettings } from '../../services/apiService';
import { AiChatWidget } from '../apk/AiChatWidget';
import { PwaInstallButton } from './PwaInstallButton';

interface PublicShellProps {
  children: ReactNode;
  hideDesktopFooter?: boolean;
  mobileHeaderTitle?: string;
  mobileWapasTo?: string;
  mobileRightAction?: ReactNode;
}

export function PublicShell({
  children,
  hideDesktopFooter = false,
  mobileHeaderTitle,
  mobileWapasTo,
  mobileRightAction,
}: PublicShellProps) {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);

  useEffect(() => {
    getSiteSettings().then(setSiteSettings).catch(() => undefined);
  }, []);

  const siteName = siteSettings?.site_name || 'Uakasha APK Hub';
  const showRequests = siteSettings?.show_requests !== false;

  const isHome = location.pathname === '/' || location.pathname.startsWith('/apk/');
  const isRequest = location.pathname === '/request';

  return (
    <div
      className="min-h-screen flex flex-col bg-page-bg pb-16 md:pb-0"
      style={{ '--color-primary': siteSettings?.accent_color || '#2563eb', '--color-primary-dark': siteSettings?.accent_color || '#2563eb' } as CSSProperties}
    >
      {/* Desktop Top Navbar */}
      <header className="hidden md:block sticky top-0 z-30 bg-surface border-b border-border">
        <div className="max-w-7xl mx-auto px-xl h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-sm">
            <span className="w-9 h-9 rounded-lg bg-primary text-on-primary flex items-center justify-center shrink-0">
              {siteSettings?.logo_url ? <img src={siteSettings.logo_url} alt="" className="w-full h-full object-contain rounded-lg" /> : <Smartphone size={20} aria-hidden="true" />}
            </span>
            <span className="font-headline text-headline-sm text-text-primary">
              {siteName}
            </span>
          </Link>
          <nav aria-label="Asal Menu" className="flex items-center gap-lg">
            <Link
              to="/"
              className={`font-label text-label-lg transition-colors duration-state-change ${
                isHome ? 'text-primary' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              Home
            </Link>
            {showRequests && <Link
              to="/request"
              className={`font-label text-label-lg transition-colors duration-state-change ${
                isRequest ? 'text-primary' : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              APK Ki Darkhwast
            </Link>}
            <PwaInstallButton />
            <Link
              to="/admin/login"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 font-label text-label-lg text-on-primary shadow-sm hover:opacity-90 transition-opacity"
            >
              <ShieldCheck size={18} aria-hidden="true" />
              Admin Panel
            </Link>
          </nav>
        </div>
      </header>

      {/* Mobile Top Bar */}
      <header className="md:hidden sticky top-0 z-30 bg-surface border-b border-border px-md py-3 flex items-center justify-between gap-sm">
        {mobileWapasTo ? (
          <Link
            to={mobileWapasTo}
            className="flex items-center gap-sm text-text-primary hover:text-primary min-w-0"
          >
            <span aria-hidden="true" className="text-lg font-semibold leading-none">
              ←
            </span>
            <span className="font-headline text-title-md truncate">
              {mobileHeaderTitle || 'Wapas'}
            </span>
          </Link>
        ) : (
          <Link to="/" className="flex items-center gap-sm min-w-0">
            <span className="w-8 h-8 rounded-lg bg-primary text-on-primary flex items-center justify-center shrink-0">
              {siteSettings?.logo_url ? <img src={siteSettings.logo_url} alt="" className="w-full h-full object-contain rounded-lg" /> : <Smartphone size={18} aria-hidden="true" />}
            </span>
            <span className="font-headline text-title-md text-text-primary truncate">
              {siteName}
            </span>
          </Link>
        )}

        <div className="flex items-center gap-2 shrink-0">
        <PwaInstallButton compact />
        {mobileRightAction ? (
          mobileRightAction
        ) : (
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Menu Band Karein' : 'Menu Kholen'}
            aria-expanded={mobileMenuOpen}
            className="w-9 h-9 rounded-lg border border-border bg-surface hover:bg-surface-dim flex items-center justify-center text-text-primary cursor-pointer shrink-0"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        )}
        </div>
      </header>

      {/* Mobile Slide-down Menu */}
      {mobileMenuOpen && !mobileWapasTo && (
        <div className="md:hidden bg-surface border-b border-border px-md py-3 space-y-2 z-20">
          <Link
            to="/"
            onClick={() => setMobileMenuOpen(false)}
            className={`block px-3 py-2 rounded-lg font-label text-label-lg ${
              isHome ? 'bg-primary-soft text-primary' : 'text-text-secondary hover:bg-surface-dim'
            }`}
          >
            Home
          </Link>
          {showRequests && <Link
            to="/request"
            onClick={() => setMobileMenuOpen(false)}
            className={`block px-3 py-2 rounded-lg font-label text-label-lg ${
              isRequest
                ? 'bg-primary-soft text-primary'
                : 'text-text-secondary hover:bg-surface-dim'
            }`}
          >
            APK Ki Darkhwast
          </Link>}
          <div className="px-3 py-2"><PwaInstallButton /></div>
          <Link
            to="/admin/login"
            onClick={() => setMobileMenuOpen(false)}
            className="block px-3 py-2 rounded-lg text-text-secondary hover:bg-surface-dim font-label text-label-lg"
          >
            Admin Login
          </Link>
        </div>
      )}

      {/* Page Body */}
      <div className="flex-1 flex flex-col">{children}</div>

      {/* Desktop Footer */}
      {!hideDesktopFooter && (
        <footer className="hidden md:block bg-surface border-t border-border py-lg px-xl">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <p className="font-body text-body-sm text-text-secondary">{siteSettings?.footer_text || '© 2025 Uakasha APK Hub'}</p>
            <Link
              to="/admin/login"
              className="font-label text-label-lg text-text-secondary hover:text-primary transition-colors duration-state-change"
            >
              Admin Login
            </Link>
          </div>
        </footer>
      )}

      {/* Mobile Fixed Bottom Navigation */}
      <nav
        aria-label="Mobile Asal Menu"
        className={`md:hidden fixed bottom-0 left-0 right-0 z-30 bg-surface border-t border-border grid ${showRequests ? 'grid-cols-3' : 'grid-cols-2'}`}
      >
        <Link
          to="/"
          className={`flex flex-col items-center justify-center py-2.5 font-label text-label-sm gap-0.5 ${
            isHome ? 'text-primary' : 'text-text-secondary hover:text-text-primary'
          }`}
        >
          <Home size={20} aria-hidden="true" />
          <span>Shuru</span>
        </Link>
        {showRequests && <Link
          to="/request"
          className={`flex flex-col items-center justify-center py-2.5 font-label text-label-sm gap-0.5 ${
            isRequest ? 'text-primary' : 'text-text-secondary hover:text-text-primary'
          }`}
        >
          <PlusSquare size={20} aria-hidden="true" />
          <span>APK Ki Darkhwast</span>
        </Link>}
        <Link
          to="/admin/login"
          className="flex flex-col items-center justify-center py-2.5 font-label text-label-sm gap-0.5 text-primary"
        >
          <ShieldCheck size={20} aria-hidden="true" />
          <span>Admin Panel</span>
        </Link>
      </nav>
      <AiChatWidget />
    </div>
  );
}
