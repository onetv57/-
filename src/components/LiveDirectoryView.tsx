import { useMemo, useState } from 'react';
import {
  Eye,
  Headphones,
  Play,
  PlusCircle,
  Radio,
  Search,
  Tv,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import {
  BroadcastChannel,
  ChannelKind,
  PublishedChannelRecord,
} from '../types/channel';

export interface LiveDirectoryEntry {
  id: string;
  name: string;
  kind: ChannelKind;
  frequencyOrHandle: string;
  category: string;
  accentColor: string;
  ownerId?: string;
  ownerName: string;
  viewerCount: number;
  isPlaying: boolean;
  currentProgramTitle: string;
  thumbnailUrl: string;
  logoUrl?: string;
  streamSourceType?: string;
  isLocalOwned: boolean;
  remoteRecord?: PublishedChannelRecord;
  localChannel?: BroadcastChannel;
}

interface LiveDirectoryViewProps {
  localChannels: BroadcastChannel[];
  publishedChannels: PublishedChannelRecord[];
  activeChannelId: string;
  currentUserId?: string;
  hasBroadcasterAccount: boolean;
  onWatchChannel: (entry: LiveDirectoryEntry) => void;
  onOpenCreateAccount: () => void;
  onOpenCreateChannel: () => void;
}

export function LiveDirectoryView({
  localChannels,
  publishedChannels,
  activeChannelId,
  currentUserId,
  hasBroadcasterAccount,
  onWatchChannel,
  onOpenCreateAccount,
  onOpenCreateChannel,
}: LiveDirectoryViewProps) {
  const [kindFilter, setKindFilter] = useState<'all' | ChannelKind>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const entries = useMemo(() => {
    const byId = new Map<string, LiveDirectoryEntry>();

    // Include published Firestore channels so all viewers can watch/listen live
    for (const rec of publishedChannels) {
      if (!rec.isPublished) continue;
      byId.set(rec.id, {
        id: rec.id,
        name: rec.name,
        kind: rec.kind,
        frequencyOrHandle: rec.frequencyOrHandle,
        category: rec.category,
        accentColor: rec.accentColor || (rec.kind === 'radio' ? '#0284c7' : '#d97706'),
        ownerId: rec.ownerId,
        ownerName: rec.ownerName || 'مذيع مدار الحر',
        viewerCount: rec.viewerCount || 640,
        isPlaying: rec.isPlaying,
        currentProgramTitle: rec.currentProgramTitle || 'بث مباشر متواصل',
        thumbnailUrl:
          rec.thumbnailUrl || '/src/assets/images/broadcast_news_studio_1795718243110.jpg',
        logoUrl: rec.logoUrl,
        streamSourceType: rec.streamSourceType,
        isLocalOwned: Boolean(currentUserId && rec.ownerId === currentUserId),
        remoteRecord: rec,
      });
    }

    // Merge local channels (defaults & current session channels)
    for (const ch of localChannels) {
      const existing = byId.get(ch.id);
      const activeVid = ch.videos[ch.currentVideoIndex] ?? ch.videos[0];
      const entry: LiveDirectoryEntry = {
        id: ch.id,
        name: ch.name,
        kind: ch.kind,
        frequencyOrHandle: ch.frequencyOrHandle,
        category: ch.category,
        accentColor:
          ch.identities.broadcast.accentColor ||
          (ch.kind === 'radio' ? '#0284c7' : '#d97706'),
        ownerId: ch.ownerId || existing?.ownerId,
        ownerName: ch.ownerName || existing?.ownerName || 'شبكة مدار البث الحر',
        viewerCount: ch.viewerCount,
        isPlaying: ch.isPlaying,
        currentProgramTitle: activeVid?.title || existing?.currentProgramTitle || 'بث مباشر',
        thumbnailUrl:
          activeVid?.thumbnailUrl ||
          existing?.thumbnailUrl ||
          '/src/assets/images/broadcast_news_studio_1795718243110.jpg',
        logoUrl: ch.logoConfig.imageUrl || existing?.logoUrl,
        streamSourceType: activeVid?.sourceType || existing?.streamSourceType,
        isLocalOwned: true,
        localChannel: ch,
        remoteRecord: existing?.remoteRecord,
      };
      byId.set(ch.id, entry);
    }

    return Array.from(byId.values());
  }, [localChannels, publishedChannels, currentUserId]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (kindFilter !== 'all' && entry.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        entry.name.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q) ||
        entry.frequencyOrHandle.toLowerCase().includes(q) ||
        entry.ownerName.toLowerCase().includes(q) ||
        entry.currentProgramTitle.toLowerCase().includes(q)
      );
    });
  }, [entries, kindFilter, searchQuery]);

  const tvCount = entries.filter((e) => e.kind === 'digital-tv').length;
  const radioCount = entries.filter((e) => e.kind === 'radio').length;

  return (
    <section className="space-y-6">
      {/* Directory Header Banner */}
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-red-600 dark:text-red-400">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span>بث حي مفتوح للمشاهدين والمستمعين</span>
            <span className="text-slate-400" aria-hidden="true">·</span>
            <span className="font-mono-tabular text-slate-600 dark:text-slate-300">
              {tvCount} قناة رقمية · {radioCount} إذاعة FM
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            القنوات والإذاعات المباشرة
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
            اختر أي قناة بث رقمي أو إذاعة صوتية لمشاهدتها أو الاستماع إليها فوراً بجودة عالية مع
            الشريط الإخباري والساعات المباشرة.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!hasBroadcasterAccount ? (
            <button
              type="button"
              onClick={onOpenCreateAccount}
              className="flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold bg-amber-600 hover:bg-amber-700 text-white rounded-xl transition-colors whitespace-nowrap"
            >
              <UserPlus className="w-4 h-4" />
              <span>إنشاء حساب لإطلاق قناتك</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenCreateChannel}
              className="flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold bg-sky-600 hover:bg-sky-500 text-white rounded-xl transition-colors whitespace-nowrap"
            >
              <PlusCircle className="w-4 h-4" />
              <span>إنشاء قناة أو إذاعة جديدة</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter & Search Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setKindFilter('all')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              kindFilter === 'all'
                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            الكل ({entries.length})
          </button>
          <button
            type="button"
            onClick={() => setKindFilter('digital-tv')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              kindFilter === 'digital-tv'
                ? 'bg-amber-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Tv className="w-3.5 h-3.5" />
            <span>القنوات التلفزيونية ({tvCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setKindFilter('radio')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
              kindFilter === 'radio'
                ? 'bg-sky-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>الإذاعات المباشرة ({radioCount})</span>
          </button>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث باسم القناة، الإذاعة، التردد، أو المذيع..."
            className="w-full pr-9 pl-3 py-2 text-xs sm:text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* Channels & Stations Grid */}
      {filteredEntries.length === 0 ? (
        <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
            لا توجد قنوات أو إذاعات مطابقة لبحثك حالياً
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            جرّب تغيير كلمة البحث أو اختيار تبويب الكل لعرض كافة القنوات المباشرة.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredEntries.map((entry) => {
            const isRadio = entry.kind === 'radio';
            const isWatchingNow = entry.id === activeChannelId;

            return (
              <article
                key={entry.id}
                className={`border rounded-2xl overflow-hidden bg-white dark:bg-slate-900 flex flex-col justify-between transition-all ${
                  isWatchingNow
                    ? 'border-amber-500 ring-1 ring-amber-500/40 shadow-lg'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                }`}
              >
                <div>
                  {/* Visual Stage Preview */}
                  <div className="relative aspect-video bg-slate-950 overflow-hidden">
                    {isRadio ? (
                      <div className="w-full h-full bg-gradient-to-br from-slate-600 via-slate-700 to-slate-800 flex flex-col items-center justify-center p-4 text-center">
                        <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-white/40 bg-slate-900/60 flex items-center justify-center mb-2 shadow-md">
                          {entry.logoUrl ? (
                            <img
                              src={entry.logoUrl}
                              alt={entry.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Radio className="w-7 h-7 text-sky-300" />
                          )}
                        </div>
                        <span
                          dir="ltr"
                          className="font-mono-tabular text-xs font-bold text-sky-200"
                        >
                          {entry.frequencyOrHandle}
                        </span>
                      </div>
                    ) : (
                      <img
                        src={entry.thumbnailUrl}
                        alt={entry.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-slate-950/50 pointer-events-none" />

                    {/* Top Overlay Badges */}
                    <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold text-white backdrop-blur-md ${
                          isRadio ? 'bg-sky-600/90' : 'bg-amber-600/90'
                        }`}
                      >
                        {isRadio ? (
                          <Radio className="w-3 h-3" />
                        ) : (
                          <Tv className="w-3 h-3" />
                        )}
                        <span>{isRadio ? 'إذاعة FM' : 'بث رقمي TV'}</span>
                      </span>

                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-950/80 border border-white/15 text-[11px] font-bold text-white">
                        <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                        <span>مباشر الآن</span>
                      </span>
                    </div>

                    {/* Bottom Overlay: Channel Logo + Frequency */}
                    <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {entry.logoUrl && !isRadio && (
                          <img
                            src={entry.logoUrl}
                            alt={entry.name}
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 rounded-md object-cover border border-white/25 shrink-0 bg-slate-900"
                          />
                        )}
                        <span
                          dir="ltr"
                          className="font-mono-tabular text-[11px] font-semibold text-slate-200 bg-slate-950/75 px-2 py-0.5 rounded truncate"
                        >
                          {entry.frequencyOrHandle}
                        </span>
                      </div>

                      <span className="inline-flex items-center gap-1 text-[11px] font-mono-tabular font-semibold text-slate-200 bg-slate-950/75 px-2 py-0.5 rounded shrink-0">
                        {isRadio ? (
                          <Headphones className="w-3 h-3 text-sky-400" />
                        ) : (
                          <Eye className="w-3 h-3 text-amber-400" />
                        )}
                        <span>{entry.viewerCount.toLocaleString('en-US')}</span>
                      </span>
                    </div>
                  </div>

                  {/* Card Details */}
                  <div className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                        {entry.name}
                      </h2>
                      {entry.isLocalOwned && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded shrink-0">
                          <UserCheck className="w-3 h-3" />
                          <span>قناتك</span>
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{entry.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>بإشراف: {entry.ownerName}</span>
                    </div>

                    <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-2 leading-relaxed pt-1">
                      يعرض الآن: {entry.currentProgramTitle}
                    </p>
                  </div>
                </div>

                {/* Watch / Listen Button */}
                <div className="px-4 pb-4 pt-1">
                  <button
                    type="button"
                    onClick={() => onWatchChannel(entry)}
                    style={{ backgroundColor: entry.accentColor }}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-bold text-white rounded-xl hover:opacity-90 transition-opacity"
                  >
                    <Play className="w-4 h-4" />
                    <span>
                      {isWatchingNow
                        ? isRadio
                          ? 'فتح مشغل الإذاعة (قيد التشغيل)'
                          : 'فتح شاشة القناة (يعرض الآن)'
                        : isRadio
                        ? 'الاستماع للإذاعة المباشرة'
                        : 'مشاهدة القناة المباشرة'}
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
