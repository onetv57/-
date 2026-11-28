import { useEffect, useState } from 'react';
import { Calendar, Clock, Play, Plus, Radio, Trash2 } from 'lucide-react';
import { InterfaceIdentity, ScheduleSlot, VideoItem } from '../types/channel';
import {
  getButtonRadiusClass,
  getIdentityInlineStyle,
  getRadiusClass,
  getSurfaceClasses,
} from '../utils/identityStyles';

interface ScheduleManagerProps {
  schedule: ScheduleSlot[];
  videos: VideoItem[];
  identity: InterfaceIdentity;
  onAddSlot: (slot: ScheduleSlot) => void;
  onDeleteSlot: (id: string) => void;
  onBroadcastSlotNow: (videoId: string) => void;
  onSyncLiveToSchedule: () => void;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function addMinutesFormatted(hhmm: string, durationMin: number): string {
  const total = (toMinutes(hhmm) + durationMin) % 1440;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function ScheduleManager({
  schedule,
  videos,
  identity,
  onAddSlot,
  onDeleteSlot,
  onBroadcastSlotNow,
  onSyncLiveToSchedule,
}: ScheduleManagerProps) {
  const [nowMinutes, setNowMinutes] = useState<number>(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  });

  const [selectedVideoId, setSelectedVideoId] = useState<string>(videos[0]?.id ?? '');
  const [startTime, setStartTime] = useState('21:30');
  const [durationMin, setDurationMin] = useState('60');
  const [repeatRule, setRepeatRule] = useState<ScheduleSlot['repeatRule']>('يومياً');
  const [notifyBeforeMin, setNotifyBeforeMin] = useState('5');

  useEffect(() => {
    const t = window.setInterval(() => {
      const d = new Date();
      setNowMinutes(d.getHours() * 60 + d.getMinutes());
    }, 30000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    if (!videos.some((v) => v.id === selectedVideoId) && videos[0]) {
      setSelectedVideoId(videos[0].id);
    }
  }, [videos, selectedVideoId]);

  const sortedSchedule = [...schedule].sort(
    (a, b) => toMinutes(a.startTime) - toMinutes(b.startTime)
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVideoId) return;
    const slot: ScheduleSlot = {
      id: `slot-${Date.now()}`,
      videoId: selectedVideoId,
      startTime,
      durationMin: Math.max(5, Number(durationMin || 30)),
      repeatRule,
      notifyBeforeMin: Math.max(0, Number(notifyBeforeMin || 0)),
    };
    onAddSlot(slot);
  };

  const radiusClass = getRadiusClass(identity.radiusStyle);
  const btnRadiusClass = getButtonRadiusClass(identity.radiusStyle);
  const surfaceClasses = getSurfaceClasses(identity.surfaceTone);
  const isVisualTimeline = identity.layoutVariant.includes('بصري');

  return (
    <section style={getIdentityInlineStyle(identity)} className="space-y-6">
      {/* Header */}
      <div
        className={`border p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${surfaceClasses} ${radiusClass}`}
      >
        <div>
          <h1 className="text-xl font-bold">{identity.interfaceTitle}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            تحكم كامل بمواعيد البث اليومي، أوقات التنبيه الذكي، والتزامن الآلي مع البث المباشر.
          </p>
        </div>

        <button
          type="button"
          onClick={onSyncLiveToSchedule}
          style={{ backgroundColor: identity.accentColor }}
          className={`flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 ${btnRadiusClass}`}
        >
          <Radio className="w-4 h-4" />
          <span>مزامنة البث مع الجدول الآن</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Add Schedule Slot Form */}
        <div className={`lg:col-span-4 border p-5 space-y-4 ${surfaceClasses} ${radiusClass}`}>
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <Calendar className="w-5 h-5" style={{ color: identity.accentColor }} />
            <h2 className="text-base font-bold">جدولة فقرة بث جديدة</h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                اختر البرنامج أو الفيديو
              </label>
              <select
                value={selectedVideoId}
                onChange={(e) => setSelectedVideoId(e.target.value)}
                className={`w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 ${btnRadiusClass}`}
              >
                {videos.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                  وقت البدء
                </label>
                <input
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className={`w-full px-3 py-2 text-sm font-mono-tabular bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 ${btnRadiusClass}`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                  المدة (دقيقة)
                </label>
                <input
                  type="number"
                  min={5}
                  max={360}
                  value={durationMin}
                  onChange={(e) => setDurationMin(e.target.value)}
                  className={`w-full px-3 py-2 text-sm font-mono-tabular bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 ${btnRadiusClass}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                  التكرار
                </label>
                <select
                  value={repeatRule}
                  onChange={(e) =>
                    setRepeatRule(e.target.value as ScheduleSlot['repeatRule'])
                  }
                  className={`w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 ${btnRadiusClass}`}
                >
                  <option value="يومياً">يومياً</option>
                  <option value="أيام العمل">أيام العمل</option>
                  <option value="نهاية الأسبوع">نهاية الأسبوع</option>
                  <option value="مرة واحدة">مرة واحدة</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                  إشعار قبل البث (دقيقة)
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={notifyBeforeMin}
                  onChange={(e) => setNotifyBeforeMin(e.target.value)}
                  className={`w-full px-3 py-2 text-sm font-mono-tabular bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 ${btnRadiusClass}`}
                />
              </div>
            </div>

            <button
              type="submit"
              style={{ backgroundColor: identity.accentColor }}
              className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 ${btnRadiusClass}`}
            >
              <Plus className="w-4 h-4" />
              <span>إضافة إلى الجدول الزمني</span>
            </button>
          </form>
        </div>

        {/* Schedule List / Table */}
        <div className={`lg:col-span-8 border p-5 space-y-4 ${surfaceClasses} ${radiusClass}`}>
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5" style={{ color: identity.accentColor }} />
              <h2 className="text-base font-bold">خريطة البرامج اليومية (EPG)</h2>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono-tabular">
              {sortedSchedule.length} فقرات مجدولة
            </span>
          </div>

          {sortedSchedule.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-300 dark:border-slate-700 rounded-lg">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                الجدول الزمني فارغ حالياً. أضف أول فقرة بث من النموذج المجاور.
              </p>
            </div>
          ) : isVisualTimeline ? (
            <div className="space-y-3">
              {sortedSchedule.map((slot) => {
                const video = videos.find((v) => v.id === slot.videoId);
                const startM = toMinutes(slot.startTime);
                const endM = startM + slot.durationMin;
                const isLiveNow = nowMinutes >= startM && nowMinutes < endM;
                const endTime = addMinutesFormatted(slot.startTime, slot.durationMin);

                return (
                  <div
                    key={slot.id}
                    className={`p-3.5 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${btnRadiusClass} ${
                      isLiveNow
                        ? 'bg-slate-100 dark:bg-slate-800/80 border-slate-400 dark:border-slate-600'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="font-mono-tabular text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                        {slot.startTime} — {endTime}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          <span
                            className="font-semibold"
                            style={isLiveNow ? { color: identity.accentColor } : undefined}
                          >
                            {isLiveNow ? 'يبث الآن حسب التوقيت' : slot.repeatRule}
                          </span>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span>إشعار قبل {slot.notifyBeforeMin} د</span>
                        </div>
                        <h3 className="text-sm font-bold truncate mt-0.5">
                          {video?.title ?? 'برنامج غير متوفر'}
                        </h3>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {video && (
                        <button
                          type="button"
                          onClick={() => onBroadcastSlotNow(video.id)}
                          className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 ${btnRadiusClass}`}
                        >
                          <Play className="w-3 h-3" />
                          <span>تشغيل الآن</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteSlot(slot.id)}
                        className={`p-1.5 text-red-500 border border-slate-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-950/30 ${btnRadiusClass}`}
                        aria-label="حذف الموعد"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-2 font-semibold">التوقيت</th>
                    <th className="py-2.5 px-2 font-semibold">البرنامج</th>
                    <th className="py-2.5 px-2 font-semibold">التكرار</th>
                    <th className="py-2.5 px-2 font-semibold">تنبيه مسبق</th>
                    <th className="py-2.5 px-2 font-semibold">الحالة</th>
                    <th className="py-2.5 px-2 font-semibold text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs sm:text-sm">
                  {sortedSchedule.map((slot) => {
                    const video = videos.find((v) => v.id === slot.videoId);
                    const startM = toMinutes(slot.startTime);
                    const endM = startM + slot.durationMin;
                    const isLiveNow = nowMinutes >= startM && nowMinutes < endM;
                    const endTime = addMinutesFormatted(slot.startTime, slot.durationMin);

                    return (
                      <tr
                        key={slot.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-2 font-mono-tabular whitespace-nowrap font-semibold">
                          {slot.startTime} - {endTime}
                        </td>
                        <td className="py-3 px-2 font-medium max-w-xs truncate">
                          {video?.title ?? 'برنامج محذوف'}
                        </td>
                        <td className="py-3 px-2 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {slot.repeatRule}
                        </td>
                        <td className="py-3 px-2 font-mono-tabular text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {slot.notifyBeforeMin} دقيقة
                        </td>
                        <td className="py-3 px-2 whitespace-nowrap">
                          <span
                            className="font-semibold text-xs"
                            style={isLiveNow ? { color: identity.accentColor } : undefined}
                          >
                            {isLiveNow ? 'يبث الآن' : startM > nowMinutes ? 'قادم' : 'مكتمل'}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-left whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {video && (
                              <button
                                type="button"
                                onClick={() => onBroadcastSlotNow(video.id)}
                                className={`px-2.5 py-1 text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 ${btnRadiusClass}`}
                              >
                                بث
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onDeleteSlot(slot.id)}
                              className={`p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 ${btnRadiusClass}`}
                              aria-label="حذف"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
