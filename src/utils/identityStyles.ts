import { CSSProperties } from 'react';
import { InterfaceIdentity, RadiusStyle, SurfaceTone } from '../types/channel';

export function getRadiusClass(radius: RadiusStyle): string {
  switch (radius) {
    case 'sharp':
      return 'rounded-sm';
    case 'soft':
      return 'rounded-2xl';
    case 'balanced':
    default:
      return 'rounded-xl';
  }
}

export function getButtonRadiusClass(radius: RadiusStyle): string {
  switch (radius) {
    case 'sharp':
      return 'rounded-sm';
    case 'soft':
      return 'rounded-xl';
    case 'balanced':
    default:
      return 'rounded-lg';
  }
}

export function getSurfaceClasses(tone: SurfaceTone): string {
  switch (tone) {
    case 'studio-dark':
      return 'bg-slate-900 text-slate-100 border-slate-800';
    case 'warm-paper':
      return 'bg-stone-50 dark:bg-stone-900 text-stone-900 dark:text-stone-100 border-stone-200 dark:border-stone-800';
    case 'cool-slate':
      return 'bg-slate-50 dark:bg-slate-900/90 text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-800';
    case 'balanced':
    default:
      return 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-800';
  }
}

export function getIdentityInlineStyle(identity: InterfaceIdentity): CSSProperties {
  return {
    fontFamily: `"${identity.fontFamily}", "IBM Plex Sans Arabic", system-ui, sans-serif`,
    '--interface-accent': identity.accentColor,
    '--interface-secondary': identity.secondaryColor,
  } as CSSProperties;
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function parseHexRgb(hex: string): { r: number; g: number; b: number } {
  const cleaned = hex.replace('#', '').trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) {
    return { r: 29, g: 78, b: 216 };
  }
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function hexToRgba(hex: string, alpha: number): string {
  const { r, g, b } = parseHexRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function adjustHexBrightness(hex: string, factor: number): string {
  const { r, g, b } = parseHexRgb(hex);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v * factor)));
  const toHex = (v: number) => v.toString(16).padStart(2, '0');
  return `#${toHex(clamp(r))}${toHex(clamp(g))}${toHex(clamp(b))}`;
}

export interface TickerColorPreset {
  id: string;
  name: string;
  breakingColor: string;
  newsColor: string;
  textColor: string;
}

export const TICKER_COLOR_PRESETS: TickerColorPreset[] = [
  {
    id: 'classic-broadcast',
    name: 'إخباري كلاسيكي',
    breakingColor: '#b91c1c',
    newsColor: '#1d4ed8',
    textColor: '#ffffff',
  },
  {
    id: 'amber-dark',
    name: 'ذهبي وكحلي',
    breakingColor: '#d97706',
    newsColor: '#0f172a',
    textColor: '#ffffff',
  },
  {
    id: 'emerald-teal',
    name: 'زمردي وبترولي',
    breakingColor: '#059669',
    newsColor: '#0f766e',
    textColor: '#ffffff',
  },
  {
    id: 'crimson-obsidian',
    name: 'قرمزي وفحمي',
    breakingColor: '#dc2626',
    newsColor: '#18181b',
    textColor: '#f8fafc',
  },
  {
    id: 'royal-violet',
    name: 'بنفسجي ونيلي',
    breakingColor: '#be185d',
    newsColor: '#4338ca',
    textColor: '#ffffff',
  },
  {
    id: 'silver-ivory',
    name: 'أبيض ورمادي فاتح',
    breakingColor: '#991b1b',
    newsColor: '#e2e8f0',
    textColor: '#0f172a',
  },
];

