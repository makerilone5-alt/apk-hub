import { useEffect, useState } from 'react';
import { Download, Smartphone } from 'lucide-react';

type InstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }> };

export function PwaInstallButton({ compact = false }: { compact?: boolean }) {
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    const onPrompt = (event: Event) => { event.preventDefault(); setInstallPrompt(event as InstallPromptEvent); };
    const onInstalled = () => { setInstalled(true); setInstallPrompt(null); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    setInstalled(window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
    return () => { window.removeEventListener('beforeinstallprompt', onPrompt); window.removeEventListener('appinstalled', onInstalled); };
  }, []);
  const handleInstall = async () => {
    if (installed) return;
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') setInstalled(true);
      setInstallPrompt(null);
      return;
    }
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    window.alert(isIos ? 'APK Hub install karne ke liye Share button dabayein, phir Add to Home Screen chunein.' : 'Browser ke menu (3 dots) mein ja kar Install app ya Add to Home screen chunein.');
  };
  return <button type="button" onClick={handleInstall} disabled={installed} className={'inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2 font-label text-label-md text-on-primary shadow-sm hover:opacity-90 transition-opacity disabled:opacity-70 disabled:cursor-default ' + (compact ? 'text-sm' : '')} aria-label={installed ? 'App Pehle Se Install Hai' : 'Install App'}>
    {installed ? <Smartphone size={17} aria-hidden="true" /> : <Download size={17} aria-hidden="true" />}
    <span>{installed ? 'App Install Hai' : 'Install App'}</span>
  </button>;
}
