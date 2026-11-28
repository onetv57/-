import { useState } from 'react';
import { Check, Palette, RotateCcw, Sparkles, Type } from 'lucide-react';
import { DEFAULT_IDENTITIES } from '../data/initialChannelData';
import {
  AllInterfaceIdentities,
  FontOption,
  InterfaceId,
  InterfaceIdentity,
  RadiusStyle,
  ScreenTextConfig,
  SurfaceTone,
} from '../types/channel';
import {
  getButtonRadiusClass,
  getIdentityInlineStyle,
  getRadiusClass,
  getSurfaceClasses,
} from '../utils/identityStyles';
import { BlueRangeSlider } from './BlueRangeSlider';

interface IdentityCustomizerViewProps {
  identities: AllInterfaceIdentities;
  screenText: ScreenTextConfig;
  onUpdateScreenText: (next: ScreenTextConfig) => void;
  onUpdateInterfaceIdentity: (id: InterfaceId, next: InterfaceIdentity) => void;
  onApplyToAll: (template: Omit<InterfaceIdentity, 'interfaceTitle' | 'layoutVariant'>) => void;
  onResetAll: () => void;
}

const INTERFACE_TABS: { id: InterfaceId; label: string; desc: string; variants: string[] }[] = [
  {
    id: 'broadcast',
    label: 'واجهة البث المباشر',
    desc: 'تتحكم في شاشة العرض الرئيسية، شريط التشغيل، وألوان البث الفضائي.',
    variants: ['شاشة سينمائية متكاملة', 'إطار أخبار كلاسيكي'],
  },
  {
    id: 'studio',
    label: 'واجهة استوديو التحكم',
    desc: 'تتحكم في لوحة إدارة الفيديوهات، الشعار، والشريط الإخباري.',
    variants: ['تخطيط متوازن', 'عرض مكثف للبيانات'],
  },
  {
    id: 'schedule',
    label: 'واجهة الجدول الزمني',
    desc: 'تتحكم في شكل دليل البرامج اليومي وطريقة عرض المواعيد.',
    variants: ['جدول زمني تفصيلي', 'خط زمني بصري'],
  },
  {
    id: 'analytics',
    label: 'واجهة التحليلات',
    desc: 'تتحكم في ألوان الرسوم البيانية، جداول الجمهور، ونمط الأرقام.',
    variants: ['مؤشرات مفصلة', 'تقرير تحليلي هادئ'],
  },
];

const PRESETS: {
  name: string;
  accentColor: string;
  secondaryColor: string;
  fontFamily: FontOption;
  surfaceTone: SurfaceTone;
  radiusStyle: RadiusStyle;
}[] = [
  {
    name: 'إخباري رصين',
    accentColor: '#b91c1c',
    secondaryColor: '#0284c7',
    fontFamily: 'Cairo',
    surfaceTone: 'studio-dark',
    radiusStyle: 'sharp',
  },
  {
    name: 'وثائقي دافئ',
    accentColor: '#d97706',
    secondaryColor: '#0f766e',
    fontFamily: 'Amiri',
    surfaceTone: 'warm-paper',
    radiusStyle: 'balanced',
  },
  {
    name: 'تقني معاصر',
    accentColor: '#2563eb',
    secondaryColor: '#059669',
    fontFamily: 'IBM Plex Sans Arabic',
    surfaceTone: 'cool-slate',
    radiusStyle: 'balanced',
  },
  {
    name: 'تراثي أصيل',
    accentColor: '#0f766e',
    secondaryColor: '#b45309',
    fontFamily: 'Tajawal',
    surfaceTone: 'balanced',
    radiusStyle: 'soft',
  },
];

const ACCENT_SWATCHES = [
  '#d97706',
  '#b91c1c',
  '#0f766e',
  '#2563eb',
  '#059669',
  '#7c3aed',
  '#be123c',
  '#0284c7',
];

const FONT_OPTIONS: { value: FontOption; label: string }[] = [
  { value: 'Cairo', label: 'Cairo — هندسي حديث' },
  { value: 'IBM Plex Sans Arabic', label: 'IBM Plex Arabic — احترافي دقيق' },
  { value: 'Tajawal', label: 'Tajawal — واضح وسلس' },
  { value: 'Almarai', label: 'Almarai — إخباري مكثف للشاشات' },
  { value: 'Changa', label: 'Changa — عناوين بارزة قوية' },
  { value: 'Noto Kufi Arabic', label: 'Noto Kufi Arabic — كوفي فضائي' },
  { value: 'Readex Pro', label: 'Readex Pro — تقني متناسق' },
  { value: 'Rubik', label: 'Rubik — عصري مرن' },
  { value: 'Amiri', label: 'Amiri — تحريري كلاسيكي' },
];

export function IdentityCustomizerView({
  identities,
  screenText,
  onUpdateScreenText,
  onUpdateInterfaceIdentity,
  onApplyToAll,
  onResetAll,
}: IdentityCustomizerViewProps) {
  const [selectedId, setSelectedId] = useState<InterfaceId>('broadcast');

  const activeMeta = INTERFACE_TABS.find((t) => t.id === selectedId) ?? INTERFACE_TABS[0];
  const current = identities[selectedId];

  const updateField = <K extends keyof InterfaceIdentity>(
    key: K,
    value: InterfaceIdentity[K]
  ) => {
    onUpdateInterfaceIdentity(selectedId, {
      ...current,
      [key]: value,
    });
  };

  const radiusClass = getRadiusClass(current.radiusStyle);
  const btnRadiusClass = getButtonRadiusClass(current.radiusStyle);
  const surfaceClasses = getSurfaceClasses(current.surfaceTone);

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            تخصيص الهوية البصرية الكاملة لكل واجهة
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            اختر كل واجهة على حدة لضبط ألوانها، خطها العربي، درجة سطحها، ونمط حوافها بشكل مستقل أو موحّد.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              onApplyToAll({
                accentColor: current.accentColor,
                secondaryColor: current.secondaryColor,
                fontFamily: current.fontFamily,
                surfaceTone: current.surfaceTone,
                radiusStyle: current.radiusStyle,
              })
            }
            className="px-3.5 py-2 text-xs font-semibold bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-lg hover:opacity-90 whitespace-nowrap shrink-0"
          >
            تعميم هذه الهوية على جميع الواجهات
          </button>

          <button
            type="button"
            onClick={onResetAll}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>استعادة الافتراضي</span>
          </button>
        </div>
      </div>

      {/* On-Screen Arabic Font Dropdown & Blue Text Size Slider */}
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Type className="w-5 h-5 text-blue-500" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                الخط وحجم النصوص المعروضة على الشاشة
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                يُطبق فوراً على الشريط الإخباري، عبارة «مباشر / بث تجريبي»، والساعة المباشرة داخل شاشة البث.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateScreenText({ fontFamily: 'Cairo', textScale: 100 })}
            className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            إعادة ضبط نصوص الشاشة
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
          <div>
            <label
              htmlFor="screen-arabic-font-select"
              className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300"
            >
              اختر الخط العربي للنصوص المعروضة على الشاشة
            </label>
            <select
              id="screen-arabic-font-select"
              value={screenText.fontFamily}
              onChange={(e) =>
                onUpdateScreenText({
                  ...screenText,
                  fontFamily: e.target.value as FontOption,
                })
              }
              className="w-full px-3 py-2.5 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {FONT_OPTIONS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                حجم النص على الشاشة
              </span>
              <span className="font-mono-tabular font-bold text-blue-600 dark:text-blue-400">
                {screenText.textScale}%
              </span>
            </div>
            <BlueRangeSlider
              value={screenText.textScale}
              min={70}
              max={150}
              onChange={(val) =>
                onUpdateScreenText({
                  ...screenText,
                  textScale: val,
                })
              }
              ariaLabel="حجم النص المعروض على الشاشة"
            />
          </div>
        </div>

        {/* Live On-Screen Typography Preview */}
        <div
          style={{
            fontFamily: `"${screenText.fontFamily}", "IBM Plex Sans Arabic", sans-serif`,
          }}
          className="rounded-lg bg-slate-950 border border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-white overflow-hidden"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              style={{
                fontSize: `${Math.round(12 * (screenText.textScale / 100))}px`,
              }}
              className="inline-flex items-center gap-1.5 bg-red-600 px-2.5 py-1 rounded font-bold shrink-0"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-white" />
              مباشر
            </span>
            <span
              style={{
                fontSize: `${Math.round(13 * (screenText.textScale / 100))}px`,
              }}
              className="font-semibold truncate"
            >
              تغطية إخبارية متواصلة — معاينة حية لخط ({screenText.fontFamily}) بحجم {screenText.textScale}%
            </span>
          </div>
          <span
            dir="ltr"
            style={{
              fontSize: `${Math.round(12 * (screenText.textScale / 100))}px`,
            }}
            className="font-bold text-blue-300 shrink-0"
          >
            عمّان 02:00
          </span>
        </div>
      </div>

      {/* Interface Selector Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {INTERFACE_TABS.map((tab) => {
          const isSelected = tab.id === selectedId;
          const tabIdentity = identities[tab.id];
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedId(tab.id)}
              className={`text-right p-4 border rounded-xl transition-colors ${
                isSelected
                  ? 'bg-white dark:bg-slate-900 border-slate-900 dark:border-slate-200'
                  : 'bg-white/60 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 hover:bg-white dark:hover:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {tab.label}
                </span>
                <span
                  className="w-4 h-4 rounded-full border border-white/20 shrink-0"
                  style={{ backgroundColor: tabIdentity.accentColor }}
                />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                {tab.desc}
              </p>
              <div className="mt-2 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                الخط: {tabIdentity.fontFamily}
              </div>
            </button>
          );
        })}
      </div>

      {/* Editor + Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controls */}
        <div className="lg:col-span-7 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Palette className="w-5 h-5" style={{ color: current.accentColor }} />
              <h2 className="text-base font-bold">إعدادات: {activeMeta.label}</h2>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateInterfaceIdentity(selectedId, DEFAULT_IDENTITIES[selectedId])
              }
              className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white"
            >
              إعادة ضبط هذه الواجهة
            </button>
          </div>

          {/* Presets */}
          <div>
            <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
              قوالب هوية جاهزة
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() =>
                    onUpdateInterfaceIdentity(selectedId, {
                      ...current,
                      accentColor: preset.accentColor,
                      secondaryColor: preset.secondaryColor,
                      fontFamily: preset.fontFamily,
                      surfaceTone: preset.surfaceTone,
                      radiusStyle: preset.radiusStyle,
                    })
                  }
                  className="p-2.5 border border-slate-200 dark:border-slate-800 rounded-lg hover:border-slate-400 dark:hover:border-slate-600 text-right transition-colors"
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: preset.accentColor }}
                    />
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: preset.secondaryColor }}
                    />
                  </div>
                  <div className="text-xs font-bold">{preset.name}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Interface Title */}
          <div>
            <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
              العنوان المخصص للواجهة
            </label>
            <input
              type="text"
              value={current.interfaceTitle}
              onChange={(e) => updateField('interfaceTitle', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
            />
          </div>

          {/* Colors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-2 text-slate-700 dark:text-slate-300">
                اللون الأساسي للواجهة
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {ACCENT_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => updateField('accentColor', hex)}
                    style={{ backgroundColor: hex }}
                    className="w-7 h-7 rounded-full flex items-center justify-center text-white border border-white/20"
                    aria-label={hex}
                  >
                    {current.accentColor === hex && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
                <input
                  type="color"
                  value={current.accentColor}
                  onChange={(e) => updateField('accentColor', e.target.value)}
                  className="w-8 h-7 rounded cursor-pointer border border-slate-300 dark:border-slate-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-2 text-slate-700 dark:text-slate-300">
                اللون الثانوي للمؤشرات
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={current.secondaryColor}
                  onChange={(e) => updateField('secondaryColor', e.target.value)}
                  className="w-10 h-8 rounded cursor-pointer border border-slate-300 dark:border-slate-700"
                />
                <span className="font-mono-tabular text-xs text-slate-500">
                  {current.secondaryColor}
                </span>
              </div>
            </div>
          </div>

          {/* Font + Layout Variant */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                الخط العربي للواجهة
              </label>
              <select
                value={current.fontFamily}
                onChange={(e) => updateField('fontFamily', e.target.value as FontOption)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
              >
                {FONT_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                نمط تخطيط الواجهة
              </label>
              <select
                value={current.layoutVariant}
                onChange={(e) => updateField('layoutVariant', e.target.value)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
              >
                {activeMeta.variants.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Surface Tone + Radius */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                نغمة السطح والخلفيات
              </label>
              <select
                value={current.surfaceTone}
                onChange={(e) => updateField('surfaceTone', e.target.value as SurfaceTone)}
                className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
              >
                <option value="balanced">متوازن قياسي</option>
                <option value="studio-dark">داكن استوديو</option>
                <option value="warm-paper">ورقي دافئ</option>
                <option value="cool-slate">أردوازي بارد</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                استدارة الحواف
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'sharp', label: 'حاد' },
                    { id: 'balanced', label: 'متوازن' },
                    { id: 'soft', label: 'ناعم' },
                  ] as const
                ).map((rad) => (
                  <button
                    key={rad.id}
                    type="button"
                    onClick={() => updateField('radiusStyle', rad.id)}
                    style={
                      current.radiusStyle === rad.id
                        ? { backgroundColor: current.accentColor, color: '#ffffff' }
                        : undefined
                    }
                    className={`py-2 text-xs font-semibold border border-slate-300 dark:border-slate-700 rounded-lg ${
                      current.radiusStyle !== rad.id
                        ? 'text-slate-700 dark:text-slate-300'
                        : ''
                    }`}
                  >
                    {rad.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Live Interface Preview */}
        <div className="lg:col-span-5 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold border-b border-slate-200 dark:border-slate-800 pb-3">
            <Sparkles className="w-4 h-4" style={{ color: current.accentColor }} />
            <span>معاينة حية للهوية المختارة</span>
          </div>

          <div
            style={getIdentityInlineStyle(current)}
            className={`border p-5 space-y-4 ${surfaceClasses} ${radiusClass}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs opacity-70">{activeMeta.label}</div>
                <h3 className="text-lg font-bold mt-0.5">{current.interfaceTitle}</h3>
              </div>
              <span
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: current.accentColor }}
              />
            </div>

            <p className="text-sm opacity-80 leading-relaxed">
              هذا نموذج حي للخط العربي المختار ({current.fontFamily}) ونمط السطح والاستدارة
              التي ستظهر فوراً عند الانتقال إلى {activeMeta.label}.
            </p>

            <div className="flex items-center gap-2 pt-2">
              <span
                style={{ backgroundColor: current.accentColor }}
                className={`px-4 py-2 text-xs font-semibold text-white ${btnRadiusClass}`}
              >
                إجراء أساسي
              </span>
              <span
                style={{ borderColor: current.secondaryColor, color: current.secondaryColor }}
                className={`px-4 py-2 text-xs font-semibold border ${btnRadiusClass}`}
              >
                إجراء ثانوي
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
