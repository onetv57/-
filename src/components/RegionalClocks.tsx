import { useEffect, useState } from 'react';
import { REGIONAL_CITIES } from '../data/initialChannelData';
import { ClockConfig, FontOption, RegionalCityId } from '../types/channel';

interface RegionalClocksProps {
  config: ClockConfig;
  compact?: boolean;
  onOverlay?: boolean;
  tickerDock?: boolean;
  scale?: number;
  textScale?: number;
  fontFamily?: FontOption;
  textColor?: string;
}

function formatCityTime(
  date: Date,
  timeZone: string,
  format24h: boolean,
  showSeconds: boolean
): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      second: showSeconds ? '2-digit' : undefined,
      hour12: !format24h,
    }).format(date);
  } catch {
    return '--:--';
  }
}

export function RegionalClocks({
  config,
  compact = false,
  onOverlay = false,
  tickerDock = false,
  scale = 1,
  textScale = 1,
  fontFamily,
  textColor,
}: RegionalClocksProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!tickerDock || config.cities.length <= 1) return;
    const cycle = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % config.cities.length);
    }, 3500);
    return () => window.clearInterval(cycle);
  }, [tickerDock, config.cities.length]);

  if (!config.enabled || config.cities.length === 0) {
    return null;
  }

  // Broadcast clock inside blue right capsule: stacked (2-line) or inline horizontal ("عمان 02:00")
  if (tickerDock) {
    const activeCityId = config.cities[activeIdx % config.cities.length];
    const activeCity = REGIONAL_CITIES[activeCityId];
    const formattedDockTime = formatCityTime(
      now,
      activeCity.timeZone,
      config.format24h,
      false
    );

    const layoutMode = config.tickerLayout ?? 'auto';
    const useInlineStyle =
      layoutMode === 'inline' || (layoutMode === 'auto' && scale <= 0.45);
    const fontStyle = {
      ...(fontFamily
        ? { fontFamily: `"${fontFamily}", "IBM Plex Sans Arabic", sans-serif` }
        : {}),
      ...(textColor ? { color: textColor } : {}),
    };

    if (useInlineStyle) {
      const maxInlinePx = Math.max(8, Math.round(13 * scale * textScale));
      return (
        <div
          dir="rtl"
          style={{
            ...fontStyle,
            fontSize: `min(${maxInlinePx}px, 16.5cqw)`,
          }}
          className={`flex items-center justify-center gap-[0.3em] leading-none whitespace-nowrap select-none w-full ${
            textColor ? '' : 'text-white'
          }`}
          aria-label={`التوقيت الآن في ${activeCity.nameAr}: ${formattedDockTime}`}
        >
          <span className="font-bold leading-none truncate">
            {activeCity.nameAr}
          </span>
          <span
            dir="ltr"
            className="font-mono-tabular font-bold tracking-tight leading-none shrink-0"
          >
            {formattedDockTime}
          </span>
        </div>
      );
    }

    const timeFontPx = Math.max(8, Math.round(15 * scale * textScale));
    const cityFontPx = Math.max(7, Math.round(10 * scale * textScale));

    return (
      <div
        style={fontStyle}
        className={`flex flex-col items-center justify-center leading-none text-center select-none ${
          textColor ? '' : 'text-white'
        }`}
        aria-label={`التوقيت الآن في ${activeCity.nameAr}: ${formattedDockTime}`}
      >
        <span
          dir="ltr"
          style={{ fontSize: `${timeFontPx}px` }}
          className="font-mono-tabular font-bold tracking-tight leading-none"
        >
          {formattedDockTime}
        </span>
        <span
          style={{ fontSize: `${cityFontPx}px` }}
          className="font-bold leading-tight mt-0.5 whitespace-nowrap opacity-95"
        >
          {activeCity.nameAr}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`flex items-center flex-wrap ${
        compact ? 'gap-x-4 gap-y-1 text-xs' : 'gap-x-5 gap-y-1.5 text-sm'
      }`}
      aria-label="ساعات العواصم العربية"
    >
      {config.cities.map((cityId: RegionalCityId, index: number) => {
        const city = REGIONAL_CITIES[cityId];
        const formatted = formatCityTime(now, city.timeZone, config.format24h, config.showSeconds);

        return (
          <div key={cityId} className="flex items-center gap-1.5 whitespace-nowrap shrink-0">
            {index > 0 && (
              <span
                className={
                  onOverlay ? 'text-slate-500 pl-2' : 'text-slate-300 dark:text-slate-700 pl-2'
                }
                aria-hidden="true"
              >
                |
              </span>
            )}
            <span
              className={`font-medium ${
                onOverlay ? 'text-slate-300' : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {city.nameAr}
            </span>
            <span
              dir="ltr"
              className={`font-mono-tabular font-semibold tracking-tight ${
                onOverlay ? 'text-white' : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {formatted}
            </span>
          </div>
        );
      })}
    </div>
  );
}
