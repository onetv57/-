import { useRef } from 'react';
import { ImagePlus, Upload, X } from 'lucide-react';
import {
  LogoAspectRatio,
  LogoConfig,
  LogoPosition,
  ScreenBadgeConfig,
  ScreenBadgePosition,
} from '../types/channel';
import { LogoDpadControl } from './LogoDpadControl';

interface LogoQuickModalProps {
  isOpen: boolean;
  onClose: () => void;
  logoConfig: LogoConfig;
  screenBadge: ScreenBadgeConfig;
  isRadioChannel?: boolean;
  radioGrayBackground?: boolean;
  radioCenterLogo?: boolean;
  onToggleRadioGrayBackground?: () => void;
  onToggleRadioCenterLogo?: () => void;
  onUpdateLogo: (next: LogoConfig) => void;
  onUpdateScreenBadge: (next: ScreenBadgeConfig) => void;
}

const ASPECT_OPTIONS: { value: LogoAspectRatio; label: string }[] = [
  { value: 'auto', label: 'تلقائي (حسب أبعاد الصورة)' },
  { value: '9:16', label: '9:16 (عمودي طويل)' },
  { value: '3:4', label: '3:4 (عمودي)' },
  { value: '1:1', label: '1:1 (مربع)' },
  { value: '4:3', label: '4:3 (قياسي)' },
  { value: '16:9', label: '16:9 (عريض أفقي)' },
];

export function LogoQuickModal({
  isOpen,
  onClose,
  logoConfig,
  screenBadge,
  isRadioChannel = false,
  radioGrayBackground = false,
  radioCenterLogo = false,
  onToggleRadioGrayBackground,
  onToggleRadioCenterLogo,
  onUpdateLogo,
  onUpdateScreenBadge,
}: LogoQuickModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateLogo({
          ...logoConfig,
          enabled: true,
          imageUrl: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="إضافة وتعديل شعار القناة ونص البث"
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <ImagePlus className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            <h2 className="text-base font-bold">الشعار ونص حالة البث</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-4">
          <div className="w-24 h-20 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-950 overflow-hidden flex items-center justify-center p-1.5 shrink-0">
            {logoConfig.imageUrl ? (
              <img
                src={logoConfig.imageUrl}
                alt={logoConfig.channelShortName}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-full object-contain"
              />
            ) : (
              <ImagePlus className="w-7 h-7 text-slate-500" />
            )}
          </div>

          <div className="flex-1 space-y-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold bg-amber-600 text-white rounded-lg hover:bg-amber-700"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>رفع صورة الشعار (PNG / JPG / SVG)</span>
            </button>

            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={logoConfig.enabled}
                onChange={(e) => onUpdateLogo({ ...logoConfig, enabled: e.target.checked })}
                className="accent-amber-600"
              />
              <span>
                {isRadioChannel
                  ? 'إظهار الشعار على شاشة البث الإذاعي'
                  : 'إظهار الشعار على شاشة البث المباشر'}
              </span>
            </label>
          </div>
        </div>

        {isRadioChannel && (
          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
              خيارات البث الإذاعي
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={radioCenterLogo}
                  onChange={() => onToggleRadioCenterLogo?.()}
                  className="accent-sky-600"
                />
                <span>تثبيت الشعار وسط البث الإذاعي</span>
              </label>

              <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={radioGrayBackground}
                  onChange={() => onToggleRadioGrayBackground?.()}
                  className="accent-slate-600"
                />
                <span>خلفية رمادية للبث الإذاعي</span>
              </label>
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-400">
            نسبة أبعاد الشعار (من 9:16 إلى 16:9)
          </label>
          <select
            value={logoConfig.aspectRatio ?? 'auto'}
            onChange={(e) =>
              onUpdateLogo({
                ...logoConfig,
                aspectRatio: e.target.value as LogoAspectRatio,
              })
            }
            className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
          >
            {ASPECT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-400">
              موقع الشعار على الشاشة
            </label>
            <select
              value={logoConfig.position}
              onChange={(e) =>
                onUpdateLogo({ ...logoConfig, position: e.target.value as LogoPosition })
              }
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
            >
              <option value="top-left">أعلى اليسار</option>
              <option value="top-right">أعلى اليمين</option>
              <option value="bottom-left">أسفل اليسار</option>
              <option value="bottom-right">أسفل اليمين</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-400">
              الحجم ({logoConfig.sizePx}px)
            </label>
            <input
              type="range"
              min={36}
              max={120}
              value={logoConfig.sizePx}
              onChange={(e) =>
                onUpdateLogo({ ...logoConfig, sizePx: Number(e.target.value) })
              }
              className="w-full accent-amber-600 mt-2"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-400">
            درجة الشفافية ({Math.round(logoConfig.opacity * 100)}%)
          </label>
          <input
            type="range"
            min={0.3}
            max={1}
            step={0.05}
            value={logoConfig.opacity}
            onChange={(e) =>
              onUpdateLogo({ ...logoConfig, opacity: Number(e.target.value) })
            }
            className="w-full accent-amber-600"
          />
        </div>

        <LogoDpadControl logoConfig={logoConfig} onUpdateLogo={onUpdateLogo} />

        {/* Screen Badge Text ("مباشر" / "بث تجريبي") + Position */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold">نص حالة البث على الشاشة</span>
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={screenBadge.enabled}
                onChange={(e) =>
                  onUpdateScreenBadge({ ...screenBadge, enabled: e.target.checked })
                }
                className="accent-amber-600"
              />
              <span>إظهار النص</span>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() =>
                onUpdateScreenBadge({ ...screenBadge, enabled: true, text: 'مباشر' })
              }
              className={`py-2 text-xs font-semibold rounded-lg border transition-colors ${
                screenBadge.enabled && screenBadge.text === 'مباشر'
                  ? 'bg-red-600 text-white border-red-600'
                  : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              كلمة «مباشر»
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateScreenBadge({ ...screenBadge, enabled: true, text: 'بث تجريبي' })
              }
              className={`py-2 text-xs font-semibold rounded-lg border transition-colors ${
                screenBadge.enabled && screenBadge.text === 'بث تجريبي'
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              «بث تجريبي»
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateScreenBadge({ ...screenBadge, showBox: !screenBadge.showBox })
              }
              className={`py-2 text-xs font-semibold rounded-lg border transition-colors ${
                !screenBadge.showBox
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                  : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {screenBadge.showBox ? 'إزالة المربع' : 'إظهار المربع'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-400">
                النص المخصص
              </label>
              <input
                type="text"
                value={screenBadge.text}
                onChange={(e) =>
                  onUpdateScreenBadge({ ...screenBadge, text: e.target.value })
                }
                className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1 text-slate-600 dark:text-slate-400">
                موقع النص على الشاشة
              </label>
              <select
                value={screenBadge.position}
                onChange={(e) =>
                  onUpdateScreenBadge({
                    ...screenBadge,
                    position: e.target.value as ScreenBadgePosition,
                  })
                }
                className="w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
              >
                <option value="beside-logo">جانب الشعار</option>
                <option value="below-logo">أسفل الشعار</option>
                <option value="top-left">أعلى اليسار</option>
                <option value="bottom-left">أسفل اليسار</option>
                <option value="bottom-right">أسفل اليمين</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-lg"
          >
            اعتماد وإغلاق
          </button>
        </div>
      </div>
    </div>
  );
}
