import { useState } from 'react';
import { Bell, BellRing, CheckCheck, Send, X } from 'lucide-react';
import { ChannelNotification, NotificationRule } from '../types/channel';

interface NotificationsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: ChannelNotification[];
  rules: NotificationRule[];
  onToggleRule: (id: string) => void;
  onMarkAllRead: () => void;
  onSendNotification: (
    title: string,
    body: string,
    category: ChannelNotification['category']
  ) => void;
}

export function NotificationsDrawer({
  isOpen,
  onClose,
  notifications,
  rules,
  onToggleRule,
  onMarkAllRead,
  onSendNotification,
}: NotificationsDrawerProps) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<ChannelNotification['category']>('تذكير برنامج');
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission | 'unsupported'>(
    typeof window !== 'undefined' && 'Notification' in window
      ? Notification.permission
      : 'unsupported'
  );

  if (!isOpen) return null;

  const requestBrowserPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const res = await Notification.requestPermission();
      setBrowserPermission(res);
    } catch {
      // Ignore permission rejection in sandbox
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    onSendNotification(title.trim(), body.trim(), category);
    setTitle('');
    setBody('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="نظام الإشعارات الذكي للمشاهدين"
    >
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 h-full border-r border-slate-200 dark:border-slate-800 flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BellRing className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            <h2 className="text-base font-bold">نظام الإشعارات الذكي للمشاهدين</h2>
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

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Browser Push Permission Card */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold">إشعارات المتصفح الفورية</div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {browserPermission === 'granted'
                  ? 'مفعّلة — ستصل التنبيهات الفورية للمشاهدين.'
                  : browserPermission === 'denied'
                  ? 'تم حظر إذن المتصفح؛ تعمل التنبيهات داخل التطبيق.'
                  : 'فعّل إذن المتصفح لتلقي تنبيهات البث المباشر.'}
              </p>
            </div>
            {browserPermission === 'default' && (
              <button
                type="button"
                onClick={requestBrowserPermission}
                className="px-3 py-1.5 text-xs font-semibold bg-amber-600 text-white rounded-lg hover:bg-amber-700 whitespace-nowrap shrink-0"
              >
                تفعيل الآن
              </button>
            )}
          </div>

          {/* Smart Automation Rules */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold">قواعد الإشعار الذكي التلقائية</h3>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl px-4">
              {rules.map((rule) => (
                <label
                  key={rule.id}
                  className="py-3 flex items-start justify-between gap-3 cursor-pointer"
                >
                  <div>
                    <div className="text-xs sm:text-sm font-semibold">{rule.title}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {rule.description}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={rule.enabled}
                    onChange={() => onToggleRule(rule.id)}
                    className="accent-amber-600 w-4 h-4 mt-1 shrink-0"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Compose & Dispatch Notification */}
          <form
            onSubmit={handleSend}
            className="space-y-3 p-4 border border-slate-200 dark:border-slate-800 rounded-xl"
          >
            <div className="flex items-center gap-2 text-sm font-bold">
              <Send className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span>إرسال إشعار فوري للمشاهدين</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as ChannelNotification['category'])
                }
                className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
              >
                <option value="تذكير برنامج">تذكير برنامج</option>
                <option value="خبر عاجل">خبر عاجل</option>
                <option value="بث مباشر">بث مباشر</option>
                <option value="تنبيه جودة">تنبيه جودة</option>
              </select>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="عنوان الإشعار..."
                className="sm:col-span-2 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
              />
            </div>

            <textarea
              rows={2}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="نص التنبيه الذي سيصل للمشاهدين..."
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
            />

            <button
              type="submit"
              className="w-full py-2 text-xs font-semibold bg-slate-900 dark:bg-amber-600 text-white rounded-lg hover:opacity-90"
            >
              بث الإشعار الذكي الآن
            </button>
          </form>

          {/* Notification History */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">سجل التنبيهات المرسلة</h3>
              <button
                type="button"
                onClick={onMarkAllRead}
                className="flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400 hover:underline"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>تحديد الكل كمقروء</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`p-3.5 border rounded-xl ${
                    n.read
                      ? 'border-slate-200 dark:border-slate-800 opacity-80'
                      : 'border-amber-500/40 bg-amber-50/40 dark:bg-amber-950/15'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                    <span className="font-semibold text-amber-700 dark:text-amber-400">
                      {n.category}
                    </span>
                    <span>
                      {n.createdAt} · وصول {n.deliveredCount.toLocaleString('en-US')}
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm font-bold flex items-center gap-1.5">
                    <Bell className="w-3.5 h-3.5 shrink-0" />
                    <span>{n.title}</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{n.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
