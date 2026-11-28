import { useEffect, useRef } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, RotateCcw } from 'lucide-react';
import { LogoConfig } from '../types/channel';

interface LogoDpadControlProps {
  logoConfig: LogoConfig;
  onUpdateLogo: (next: LogoConfig) => void;
  variant?: 'inline' | 'overlay';
  onCloseOverlay?: () => void;
}

const STEP_PX = 8;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function LogoDpadControl({
  logoConfig,
  onUpdateLogo,
  variant = 'inline',
  onCloseOverlay,
}: LogoDpadControlProps) {
  const holdTimerRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);
  const latestLogoRef = useRef(logoConfig);
  latestLogoRef.current = logoConfig;

  const stopHold = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (holdIntervalRef.current !== null) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopHold();
  }, []);

  const nudge = (dx: number, dy: number) => {
    const curr = latestLogoRef.current;
    const nextX = clamp((curr.offsetX ?? 0) + dx, -320, 320);
    const nextY = clamp((curr.offsetY ?? 0) + dy, -220, 220);
    onUpdateLogo({
      ...curr,
      offsetX: nextX,
      offsetY: nextY,
    });
  };

  const startHold = (dx: number, dy: number) => {
    stopHold();
    nudge(dx, dy);
    holdTimerRef.current = window.setTimeout(() => {
      holdIntervalRef.current = window.setInterval(() => {
        nudge(dx, dy);
      }, 70);
    }, 220);
  };

  const resetOffset = () => {
    onUpdateLogo({
      ...logoConfig,
      offsetX: 0,
      offsetY: 0,
    });
  };

  const ox = logoConfig.offsetX ?? 0;
  const oy = logoConfig.offsetY ?? 0;
  const isOverlay = variant === 'overlay';

  const padBtnClass = isOverlay
    ? 'w-9 h-9 flex items-center justify-center rounded-lg bg-slate-950/90 hover:bg-red-600/90 active:bg-red-600 text-red-400 hover:text-white border-2 border-red-500/80 transition-colors select-none touch-none cursor-pointer shadow-md'
    : 'w-9 h-9 flex items-center justify-center rounded-lg bg-white dark:bg-slate-900 hover:bg-red-500/15 active:bg-red-600 active:text-white text-red-600 dark:text-red-400 border-2 border-red-500/75 transition-colors select-none touch-none cursor-pointer';

  return (
    <div
      className={
        isOverlay
          ? 'bg-slate-950/85 backdrop-blur-md border border-red-500/50 rounded-2xl p-3 shadow-2xl flex flex-col items-center gap-2'
          : 'flex items-center justify-between gap-4 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50'
      }
    >
      {!isOverlay && (
        <div className="space-y-1">
          <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
            تحريك موضع الشعار بالأسهم
          </div>
          <div className="text-[11px] text-slate-500 dark:text-slate-400">
            اضغط أو استمر بالضغط لتحريك الشعار بدقة في الاتجاهات الأربعة
          </div>
          <div className="font-mono-tabular text-[11px] font-semibold text-red-600 dark:text-red-400">
            X: {ox > 0 ? `+${ox}` : ox}px · Y: {oy > 0 ? `+${oy}` : oy}px
          </div>
        </div>
      )}

      {isOverlay && (
        <div className="w-full flex items-center justify-between gap-3 text-[11px] text-white font-semibold">
          <span>تحريك الشعار</span>
          <span className="font-mono-tabular text-red-300">
            ({ox},{oy})
          </span>
        </div>
      )}

      {/* 4-Way Cross D-Pad (LTR so Left/Right directions match screen space) */}
      <div
        dir="ltr"
        className="grid grid-cols-3 grid-rows-3 gap-1 w-fit shrink-0"
        onPointerUp={stopHold}
        onPointerLeave={stopHold}
        onPointerCancel={stopHold}
      >
        <div />
        <button
          type="button"
          onPointerDown={() => startHold(0, -STEP_PX)}
          onPointerUp={stopHold}
          className={padBtnClass}
          title="تحريك للأعلى"
          aria-label="تحريك الشعار للأعلى"
        >
          <ChevronUp className="w-5 h-5" />
        </button>
        <div />

        <button
          type="button"
          onPointerDown={() => startHold(-STEP_PX, 0)}
          onPointerUp={stopHold}
          className={padBtnClass}
          title="تحريك لليسار"
          aria-label="تحريك الشعار لليسار"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={resetOffset}
          className={
            isOverlay
              ? 'w-9 h-9 flex items-center justify-center rounded-lg bg-slate-900/90 hover:bg-slate-800 text-slate-300 border border-slate-700 transition-colors'
              : 'w-9 h-9 flex items-center justify-center rounded-lg bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors'
          }
          title="إعادة الشعار لنقطة البداية"
          aria-label="إعادة ضبط موضع الشعار"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onPointerDown={() => startHold(STEP_PX, 0)}
          onPointerUp={stopHold}
          className={padBtnClass}
          title="تحريك لليمين"
          aria-label="تحريك الشعار لليمين"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        <div />
        <button
          type="button"
          onPointerDown={() => startHold(0, STEP_PX)}
          onPointerUp={stopHold}
          className={padBtnClass}
          title="تحريك للأسفل"
          aria-label="تحريك الشعار للأسفل"
        >
          <ChevronDown className="w-5 h-5" />
        </button>
        <div />
      </div>

      {isOverlay && onCloseOverlay && (
        <button
          type="button"
          onClick={onCloseOverlay}
          className="w-full py-1 text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg border border-slate-700"
        >
          إغلاق
        </button>
      )}
    </div>
  );
}
