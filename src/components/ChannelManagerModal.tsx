import { useState } from 'react';
import {
  Check,
  Globe,
  Pencil,
  PlusCircle,
  Radio,
  ShieldCheck,
  Trash2,
  Tv,
  UserPlus,
  X,
} from 'lucide-react';
import { BroadcastChannel, ChannelKind } from '../types/channel';

interface ChannelManagerModalProps {
  isOpen: boolean;
  channels: BroadcastChannel[];
  activeChannelId: string;
  hasAccount: boolean;
  broadcasterName?: string;
  onOpenAccountModal: () => void;
  onClose: () => void;
  onSelectChannel: (channelId: string) => void;
  onCreateChannel: (params: {
    name: string;
    kind: ChannelKind;
    frequencyOrHandle: string;
    category: string;
    accentColor: string;
    isPublished?: boolean;
  }) => void;
  onUpdateChannel: (
    channelId: string,
    updates: {
      name: string;
      frequencyOrHandle: string;
      category: string;
      accentColor: string;
    }
  ) => void;
  onDeleteChannel: (channelId: string) => void;
}

const ACCENT_PRESETS = ['#d97706', '#0284c7', '#b91c1c', '#059669', '#7c3aed', '#0f766e'];

const CATEGORY_OPTIONS: Record<ChannelKind, string[]> = {
  'digital-tv': [
    'فضائية إخبارية ووثائقية',
    'قناة ثقافية وتعليمية',
    'بث رقمي مجتمعي حر',
    'قناة رياضية وشبابية',
  ],
  radio: [
    'إذاعة إخبارية وحوارية',
    'إذاعة ثقافية وأدبية',
    'إذاعة موسيقية هادئة FM',
    'إذاعة شبابية ومجتمعية',
  ],
};

export function ChannelManagerModal({
  isOpen,
  channels,
  activeChannelId,
  hasAccount,
  broadcasterName,
  onOpenAccountModal,
  onClose,
  onSelectChannel,
  onCreateChannel,
  onUpdateChannel,
  onDeleteChannel,
}: ChannelManagerModalProps) {
  const [kind, setKind] = useState<ChannelKind>('digital-tv');
  const [name, setName] = useState('');
  const [frequencyOrHandle, setFrequencyOrHandle] = useState('');
  const [category, setCategory] = useState(CATEGORY_OPTIONS['digital-tv'][0]);
  const [accentColor, setAccentColor] = useState('#d97706');
  const [publishToDirectory, setPublishToDirectory] = useState(true);

  const [editingChannelId, setEditingChannelId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editFreq, setEditFreq] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editAccent, setEditAccent] = useState('#d97706');

  if (!isOpen) return null;

  const startEditingChannel = (ch: BroadcastChannel) => {
    setEditingChannelId(ch.id);
    setEditName(ch.name);
    setEditFreq(ch.frequencyOrHandle);
    setEditCategory(ch.category);
    setEditAccent(ch.identities.broadcast.accentColor || '#d97706');
  };

  const handleSaveChannelEdit = (channelId: string) => {
    if (!editName.trim()) return;
    onUpdateChannel(channelId, {
      name: editName.trim(),
      frequencyOrHandle: editFreq.trim() || 'CH-101 · HD',
      category: editCategory.trim() || CATEGORY_OPTIONS['digital-tv'][0],
      accentColor: editAccent,
    });
    setEditingChannelId(null);
  };

  const handleKindChange = (nextKind: ChannelKind) => {
    setKind(nextKind);
    setCategory(CATEGORY_OPTIONS[nextKind][0]);
    setAccentColor(nextKind === 'radio' ? '#0284c7' : '#d97706');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const defaultFreq =
      kind === 'radio'
        ? `${(90 + (channels.length % 15) * 0.7).toFixed(1)} FM · DAB+`
        : `CH-${101 + channels.length} · Digital HD`;

    onCreateChannel({
      name: name.trim(),
      kind,
      frequencyOrHandle: frequencyOrHandle.trim() || defaultFreq,
      category,
      accentColor,
      isPublished: publishToDirectory,
    });
    setName('');
    setFrequencyOrHandle('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="إنشاء وإدارة قنوات البث الرقمي والإذاعة"
    >
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-amber-500" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              إنشاء قناة البث الرقمي والإذاعة
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-lg"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-6">
          {/* Existing Channels Switcher */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700 dark:text-slate-300">
                القنوات والإذاعات النشطة ({channels.length})
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                انقر على أي قناة للتبديل والتحكم بمحتواها المستقل
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {channels.map((ch) => {
                const isActive = ch.id === activeChannelId;
                const isRadio = ch.kind === 'radio';
                const isEditing = editingChannelId === ch.id;

                if (isEditing) {
                  return (
                    <div
                      key={ch.id}
                      className="sm:col-span-2 p-3.5 rounded-xl border border-sky-500 bg-sky-500/5 dark:bg-sky-950/30 space-y-3"
                    >
                      <div className="flex items-center justify-between text-xs font-bold text-slate-900 dark:text-white">
                        <span>
                          تعديل بيانات {isRadio ? 'الإذاعة' : 'القناة'}: {ch.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditingChannelId(null)}
                          className="text-slate-400 hover:text-slate-700 dark:hover:text-white"
                          aria-label="إلغاء التعديل"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold mb-1 text-slate-600 dark:text-slate-300">
                            {isRadio ? 'اسم الإذاعة' : 'اسم القناة'}
                          </label>
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:border-sky-500"
                            autoFocus
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold mb-1 text-slate-600 dark:text-slate-300">
                            {isRadio ? 'التردد (FM / DAB+)' : 'تردد / رمز القناة'}
                          </label>
                          <input
                            type="text"
                            dir="ltr"
                            value={editFreq}
                            onChange={(e) => setEditFreq(e.target.value)}
                            className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg font-mono-tabular focus:outline-none focus:border-sky-500"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          {ACCENT_PRESETS.map((hex) => (
                            <button
                              key={hex}
                              type="button"
                              onClick={() => setEditAccent(hex)}
                              style={{ backgroundColor: hex }}
                              className="w-6 h-6 rounded-full flex items-center justify-center text-white border border-white/20"
                              aria-label={hex}
                            >
                              {editAccent === hex && <Check className="w-3 h-3" />}
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingChannelId(null)}
                            className="px-3 py-1.5 text-xs font-semibold border border-slate-300 dark:border-slate-700 rounded-lg"
                          >
                            إلغاء
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveChannelEdit(ch.id)}
                            className="px-3.5 py-1.5 text-xs font-bold bg-sky-600 text-white rounded-lg hover:bg-sky-500"
                          >
                            حفظ الاسم
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={ch.id}
                    className={`flex items-center justify-between gap-2 p-3 rounded-xl border transition-all ${
                      isActive
                        ? 'border-amber-500 bg-amber-500/10 dark:bg-amber-500/10'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 hover:border-slate-400 dark:hover:border-slate-600'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectChannel(ch.id);
                        onClose();
                      }}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-right"
                    >
                      <span
                        style={{ backgroundColor: ch.identities.broadcast.accentColor }}
                        className="w-9 h-9 rounded-lg flex items-center justify-center text-white shrink-0"
                      >
                        {isRadio ? <Radio className="w-4 h-4" /> : <Tv className="w-4 h-4" />}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {ch.name}
                          </span>
                          {isActive && (
                            <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono-tabular">
                          {isRadio ? 'إذاعة' : 'بث رقمي'} · {ch.frequencyOrHandle}
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEditingChannel(ch)}
                        className="p-1.5 text-sky-600 dark:text-sky-400 hover:bg-sky-500/10 rounded-lg"
                        title={`تعديل اسم ${isRadio ? 'الإذاعة' : 'القناة'}`}
                        aria-label={`تعديل ${ch.name}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      {channels.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteChannel(ch.id)}
                          className="p-1.5 text-red-500 hover:bg-red-500/10 rounded-lg"
                          title="حذف القناة"
                          aria-label={`حذف ${ch.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Create New Channel Form (Requires Account) */}
          {!hasAccount ? (
            <div className="border-t border-slate-200 dark:border-slate-800 pt-5">
              <div className="p-5 rounded-2xl border border-amber-500/40 bg-amber-500/10 text-center space-y-3">
                <div className="w-11 h-11 rounded-xl bg-amber-600 text-white flex items-center justify-center mx-auto">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    أنشئ حساباً أولاً لإطلاق قناة البث الرقمي والإذاعة
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
                    لإنشاء قناة بث رقمي أو إذاعة FM خاصة بك ونشرها للمشاهدين في واجهة القنوات
                    والإذاعات المباشرة، يرجى إنشاء حساب المذيع أولاً.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAccountModal();
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-xl transition-colors"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>إنشاء حساب الآن</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  إضافة قناة جديدة
                </h3>
                {broadcasterName && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>باسم حساب: {broadcasterName}</span>
                  </span>
                )}
              </div>

            {/* Kind Selector */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleKindChange('digital-tv')}
                className={`p-3 rounded-xl border text-right flex items-center gap-3 transition-colors ${
                  kind === 'digital-tv'
                    ? 'border-amber-500 bg-amber-500/10 text-slate-900 dark:text-white'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                <div className="w-9 h-9 rounded-lg bg-amber-600 text-white flex items-center justify-center shrink-0">
                  <Tv className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold">قناة بث رقمي (TV)</div>
                  <div className="text-[11px] opacity-75">بث مرئي متعدد الجودات</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleKindChange('radio')}
                className={`p-3 rounded-xl border text-right flex items-center gap-3 transition-colors ${
                  kind === 'radio'
                    ? 'border-sky-500 bg-sky-500/10 text-slate-900 dark:text-white'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                <div className="w-9 h-9 rounded-lg bg-sky-600 text-white flex items-center justify-center shrink-0">
                  <Radio className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold">قناة إذاعة (راديو FM)</div>
                  <div className="text-[11px] opacity-75">موجة صوتية ومحلل طيف حي</div>
                </div>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                  {kind === 'radio' ? 'اسم الإذاعة' : 'اسم قناة البث الرقمي'}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={
                    kind === 'radio' ? 'مثال: إذاعة صوت عمّان FM' : 'مثال: قناة الشرق الرقمية'
                  }
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                  {kind === 'radio' ? 'تردد البث (FM / DAB+)' : 'رقم / تردد القناة الرقمي'}
                </label>
                <input
                  type="text"
                  value={frequencyOrHandle}
                  onChange={(e) => setFrequencyOrHandle(e.target.value)}
                  placeholder={kind === 'radio' ? '98.5 FM · DAB+' : `CH-${101 + channels.length} · HD`}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg font-mono-tabular"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                  التصنيف والمحتوى
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
                >
                  {CATEGORY_OPTIONS[kind].map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                  لون هوية القناة
                </label>
                <div className="flex items-center gap-2 py-1">
                  {ACCENT_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setAccentColor(hex)}
                      style={{ backgroundColor: hex }}
                      className="w-7 h-7 rounded-full flex items-center justify-center text-white border border-white/20"
                      aria-label={hex}
                    >
                      {accentColor === hex && <Check className="w-3.5 h-3.5" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 cursor-pointer">
              <div className="flex items-center gap-2 text-xs">
                <Globe className="w-4 h-4 text-sky-500 shrink-0" />
                <div>
                  <div className="font-bold text-slate-800 dark:text-slate-100">
                    نشر في واجهة القنوات والإذاعات المباشرة
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    يظهر البث مباشرةً للمشاهدين في دليل القنوات والإذاعات المباشرة
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={publishToDirectory}
                onChange={(e) => setPublishToDirectory(e.target.checked)}
                className="w-4 h-4 accent-sky-600"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold border border-slate-300 dark:border-slate-700 rounded-lg"
              >
                إلغاء
              </button>
              <button
                type="submit"
                style={{ backgroundColor: accentColor }}
                className="px-5 py-2 text-xs font-bold text-white rounded-lg hover:opacity-90"
              >
                إنشاء وتشغيل {kind === 'radio' ? 'الإذاعة' : 'القناة'} الآن
              </button>
            </div>
          </form>
          )}
        </div>
      </div>
    </div>
  );
}
