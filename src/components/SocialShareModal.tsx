import { useState } from 'react';
import { Check, Copy, Share2, X } from 'lucide-react';

interface SocialShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  channelName: string;
  currentProgramTitle: string;
  onShareRecorded: () => void;
}

export function SocialShareModal({
  isOpen,
  onClose,
  channelName,
  currentProgramTitle,
  onShareRecorded,
}: SocialShareModalProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  if (!isOpen) return null;

  const currentUrl =
    typeof window !== 'undefined' ? window.location.href : 'https://madar-broadcast.free';
  const shareText = encodeURIComponent(
    `شاهد الآن البث المباشر المجاني لقناة ${channelName}: ${currentProgramTitle}`
  );
  const encodedUrl = encodeURIComponent(currentUrl);

  const embedCode = `<iframe src="${currentUrl}" width="100%" height="540" frameborder="0" allowfullscreen title="${channelName}"></iframe>`;
  const m3uSnippet = `#EXTM3U\n#EXTINF:-1 tvg-name="${channelName}" group-title="قنوات حرة مجانية",${channelName}\n${currentUrl}`;

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onShareRecorded();
      window.setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const socialLinks = [
    {
      name: 'واتساب',
      href: `https://wa.me/?text=${shareText}%20${encodedUrl}`,
    },
    {
      name: 'تيليغرام',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${shareText}`,
    },
    {
      name: 'منصة X',
      href: `https://twitter.com/intent/tweet?text=${shareText}&url=${encodedUrl}`,
    },
    {
      name: 'فيسبوك',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="مشاركة القناة الفضائية"
    >
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Share2 className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            <h2 className="text-base font-bold">مشاركة البث المباشر والتضمين</h2>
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

        {/* Social Network Buttons */}
        <div>
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
            مشاركة سريعة عبر الشبكات الاجتماعية
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {socialLinks.map((soc) => (
              <a
                key={soc.name}
                href={soc.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onShareRecorded}
                className="py-2.5 px-3 text-center text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {soc.name}
              </a>
            ))}
          </div>
        </div>

        {/* Direct Link */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400">
            رابط البث المباشر المجاني
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              dir="ltr"
              value={currentUrl}
              className="flex-1 px-3 py-2 text-xs font-mono-tabular bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
            />
            <button
              type="button"
              onClick={() => handleCopy('link', currentUrl)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-amber-600 text-white rounded-lg hover:bg-amber-700 shrink-0"
            >
              {copiedKey === 'link' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>تم النسخ</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>نسخ</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Iframe Embed */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              كود التضمين للمواقع (Iframe)
            </label>
            <button
              type="button"
              onClick={() => handleCopy('embed', embedCode)}
              className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline"
            >
              {copiedKey === 'embed' ? 'تم نسخ الكود' : 'نسخ كود التضمين'}
            </button>
          </div>
          <textarea
            readOnly
            dir="ltr"
            rows={2}
            value={embedCode}
            className="w-full px-3 py-2 text-xs font-mono-tabular bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
          />
        </div>

        {/* M3U IPTV Playlist */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              بطاقة قائمة تشغيل IPTV (M3U الحر)
            </label>
            <button
              type="button"
              onClick={() => handleCopy('m3u', m3uSnippet)}
              className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline"
            >
              {copiedKey === 'm3u' ? 'تم النسخ' : 'نسخ M3U'}
            </button>
          </div>
          <textarea
            readOnly
            dir="ltr"
            rows={3}
            value={m3uSnippet}
            className="w-full px-3 py-2 text-xs font-mono-tabular bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg"
          />
        </div>
      </div>
    </div>
  );
}
