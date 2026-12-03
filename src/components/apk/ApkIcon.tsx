import { PlayCircle, MessageCircle, Music, Film, Sparkles, Smartphone } from 'lucide-react';
import type { Apk } from '../../types';

interface ApkIconProps {
  apk: Pick<Apk, 'name' | 'icon_url' | 'icon_preset'>;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const sizeMap = {
  sm: { box: 'w-9 h-9 rounded-lg', icon: 18 },
  md: { box: 'w-14 h-14 rounded-xl', icon: 28 },
  lg: { box: 'w-16 h-16 rounded-xl', icon: 32 },
  xl: { box: 'w-20 h-20 md:w-24 md:h-24 rounded-2xl', icon: 42 },
};

const presetConfig: Record<
  NonNullable<Apk['icon_preset']>,
  { bg: string; color: string; Icon: typeof PlayCircle }
> = {
  play_circle: { bg: 'bg-error-bg', color: 'text-error', Icon: PlayCircle },
  chat: { bg: 'bg-success-bg', color: 'text-accent-dark', Icon: MessageCircle },
  music_note: { bg: 'bg-success-bg', color: 'text-accent-dark', Icon: Music },
  movie: { bg: 'bg-primary-soft', color: 'text-primary', Icon: Film },
  photo_filter: { bg: 'bg-warning-bg', color: 'text-warning', Icon: Sparkles },
  android: { bg: 'bg-primary-soft', color: 'text-primary', Icon: Smartphone },
};

export function ApkIcon({ apk, size = 'lg' }: ApkIconProps) {
  const { box, icon } = sizeMap[size];

  if (apk.icon_url) {
    return (
      <img
        src={apk.icon_url}
        alt={`${apk.name} icon`}
        className={`${box} object-cover border border-border shrink-0 bg-surface-dim`}
      />
    );
  }

  const preset = presetConfig[apk.icon_preset || 'android'] || presetConfig.android;
  const IconComp = preset.Icon;

  return (
    <div
      className={`${box} ${preset.bg} border border-border flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      <IconComp size={icon} className={preset.color} />
    </div>
  );
}
