import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  FileVideo,
  ImagePlus,
  Link2,
  Newspaper,
  Palette,
  Pencil,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { REGIONAL_CITIES } from '../data/initialChannelData';
import {
  ClockConfig,
  ClockTickerLayout,
  InterfaceIdentity,
  LogoAspectRatio,
  LogoConfig,
  LogoPosition,
  RegionalCityId,
  ScreenBadgeConfig,
  ScreenBadgePosition,
  TickerConfig,
  TickerItem,
  TickerStyle,
  VideoItem,
  VideoLicense,
} from '../types/channel';
import {
  TICKER_COLOR_PRESETS,
  formatDuration,
  getButtonRadiusClass,
  getIdentityInlineStyle,
  getRadiusClass,
  getSurfaceClasses,
} from '../utils/identityStyles';
import { BlueRangeSlider } from './BlueRangeSlider';
import { LogoDpadControl } from './LogoDpadControl';
import { extractYouTubeTarget, isM3u8Url, parseStreamUrl } from '../utils/streamParser';

interface StudioControlPanelProps {
  videos: VideoItem[];
  currentVideoIndex: number;
  autoAdvance: boolean;
  logoConfig: LogoConfig;
  screenBadge: ScreenBadgeConfig;
  tickerConfig: TickerConfig;
  clockConfig: ClockConfig;
  identity: InterfaceIdentity;
  onAddVideo: (video: VideoItem) => void;
  onDeleteVideo: (id: string) => void;
  onMoveVideo: (index: number, direction: 'up' | 'down') => void;
  onPlayVideoNow: (index: number) => void;
  onToggleAutoAdvance: () => void;
  onUpdateLogo: (next: LogoConfig) => void;
  onUpdateScreenBadge: (next: ScreenBadgeConfig) => void;
  onUpdateTicker: (next: TickerConfig) => void;
  onUpdateClock: (next: ClockConfig) => void;
}

const CATEGORIES: VideoItem['category'][] = [
  'أخبار',
  'وثائقي',
  'ثقافة',
  'علوم وتقنية',
  'بث مجتمعي',
];

const LICENSES: VideoLicense[] = [
  'CC0 بدون حقوق',
  'ملكية عامة',
  'CC-BY مفتوح',
  'محتوى أصلي حر',
];

const DEFAULT_BACKDROPS = [
  {
    label: 'استوديو الأخبار',
    url: '/src/assets/images/broadcast_news_studio_1795718243110.jpg',
  },
  {
    label: 'مشهد وثائقي طبيعي',
    url: '/src/assets/images/documentary_levant_landscape_1795718243030.jpg',
  },
  {
    label: 'قاعة التراث الثقافي',
    url: '/src/assets/images/culture_arab_heritage_1795718243811.jpg',
  },
];

export function StudioControlPanel({
  videos,
  currentVideoIndex,
  autoAdvance,
  logoConfig,
  screenBadge,
  tickerConfig,
  clockConfig,
  identity,
  onAddVideo,
  onDeleteVideo,
  onMoveVideo,
  onPlayVideoNow,
  onToggleAutoAdvance,
  onUpdateLogo,
  onUpdateScreenBadge,
  onUpdateTicker,
  onUpdateClock,
}: StudioControlPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'الكل' | VideoItem['category']>('الكل');

  // New Video Form State
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<VideoItem['category']>('وثائقي');
  const [newLicense, setNewLicense] = useState<VideoLicense>('CC0 بدون حقوق');
  const [newDurationMin, setNewDurationMin] = useState('5');
  const [newDescription, setNewDescription] = useState('');
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [newThumbnailUrl, setNewThumbnailUrl] = useState(DEFAULT_BACKDROPS[0].url);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [streamMode, setStreamMode] = useState<'hls-m3u8' | 'youtube-live' | 'file'>('hls-m3u8');
  const [streamError, setStreamError] = useState('');

  // New Ticker Item State
  const [tickerText, setTickerText] = useState('');
  const [tickerLabel, setTickerLabel] = useState<TickerItem['label']>('عاجل');
  const [editingTickerId, setEditingTickerId] = useState<string | null>(null);
  const [editingTickerText, setEditingTickerText] = useState('');

  const videoFileInputRef = useRef<HTMLInputElement>(null);
  const logoFileInputRef = useRef<HTMLInputElement>(null);

  const radiusClass = getRadiusClass(identity.radiusStyle);
  const btnRadiusClass = getButtonRadiusClass(identity.radiusStyle);
  const surfaceClasses = getSurfaceClasses(identity.surfaceTone);
  const isCompactDensity = identity.layoutVariant.includes('مكثف');

  const handleVideoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setNewVideoUrl(objectUrl);
    setUploadedFileName(file.name);
    if (!newTitle.trim()) {
      setNewTitle(file.name.replace(/\.[^/.]+$/, ''));
    }

    // Try reading real duration from video metadata
    const tempVideo = document.createElement('video');
    tempVideo.preload = 'metadata';
    tempVideo.src = objectUrl;
    tempVideo.onloadedmetadata = () => {
      if (Number.isFinite(tempVideo.duration) && tempVideo.duration > 0) {
        setNewDurationMin(String(Math.max(1, Math.round(tempVideo.duration / 60))));
      }
    };
  };

  const handleLogoFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  const handleCreateVideo = (e: React.FormEvent) => {
    e.preventDefault();
    setStreamError('');
    if (!newTitle.trim()) return;

    const trimmedUrl = newVideoUrl.trim();
    const durationSec = Math.max(30, Math.round(Number(newDurationMin || 5) * 60));

    let sourceType: VideoItem['sourceType'] = 'studio-feed';
    let finalVideoUrl = trimmedUrl || undefined;
    let finalThumb = newThumbnailUrl;
    let isLiveStream = false;

    if (uploadedFileName) {
      sourceType = 'local-file';
    } else if (trimmedUrl) {
      if (streamMode === 'youtube-live' && !extractYouTubeTarget(trimmedUrl)) {
        setStreamError('يرجى إدخال رابط يوتيوب صحيح (مثل youtube.com/watch?v=... أو youtube.com/live/... أو youtu.be/...)');
        return;
      }
      const parsed = parseStreamUrl(trimmedUrl, streamMode === 'file' ? 'external-url' : streamMode);
      if (parsed) {
        sourceType = parsed.sourceType;
        finalVideoUrl = parsed.normalizedUrl;
        isLiveStream = parsed.isLiveStream;
        if (parsed.suggestedThumbnailUrl) {
          finalThumb = parsed.suggestedThumbnailUrl;
        }
      }
    }

    const created: VideoItem = {
      id: `vid-${Date.now()}`,
      title: newTitle.trim(),
      category: newCategory,
      durationSec,
      license: newLicense,
      sourceType,
      videoUrl: finalVideoUrl,
      isLiveStream,
      thumbnailUrl: finalThumb,
      description:
        newDescription.trim() ||
        (sourceType === 'hls-m3u8'
          ? 'بث مباشر عبر بروتوكول HLS (.m3u8) على شاشة قناة مدار.'
          : sourceType === 'youtube-live'
          ? 'بث مباشر مدمج من يوتيوب لايف مع شريط الأخبار والشعار والساعات.'
          : 'مادة مرئية مجانية بدون حقوق مضافة إلى جدول البث التلقائي في قناة مدار.'),
      qualitiesAvailable: ['1080p', '720p', '480p', '360p'],
      playsCount: 0,
      completionRate: 100,
      addedAt: new Date().toISOString().slice(0, 10),
    };

    onAddVideo(created);
    setNewTitle('');
    setNewDescription('');
    setNewVideoUrl('');
    setUploadedFileName('');
    setStreamError('');
  };

  const handleAddTickerItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tickerText.trim()) return;
    const item: TickerItem = {
      id: `tick-${Date.now()}`,
      label: tickerLabel,
      text: tickerText.trim(),
      active: true,
    };
    onUpdateTicker({
      ...tickerConfig,
      enabled: true,
      items: [item, ...tickerConfig.items],
    });
    setTickerText('');
  };

  const toggleTickerItem = (id: string) => {
    onUpdateTicker({
      ...tickerConfig,
      items: tickerConfig.items.map((item) =>
        item.id === id ? { ...item, active: !item.active } : item
      ),
    });
  };

  const deleteTickerItem = (id: string) => {
    onUpdateTicker({
      ...tickerConfig,
      items: tickerConfig.items.filter((item) => item.id !== id),
    });
  };

  const saveEditedTickerItem = (id: string) => {
    const trimmed = editingTickerText.trim();
    if (!trimmed) return;
    onUpdateTicker({
      ...tickerConfig,
      items: tickerConfig.items.map((item) =>
        item.id === id ? { ...item, text: trimmed } : item
      ),
    });
    setEditingTickerId(null);
    setEditingTickerText('');
  };

  const toggleCity = (cityId: RegionalCityId) => {
    const exists = clockConfig.cities.includes(cityId);
    const nextCities = exists
      ? clockConfig.cities.filter((c) => c !== cityId)
      : [...clockConfig.cities, cityId];
    onUpdateClock({
      ...clockConfig,
      cities: nextCities.length > 0 ? nextCities : ['amman'],
    });
  };

  const filteredVideos = videos.filter((vid) => {
    const matchesCategory = categoryFilter === 'الكل' || vid.category === categoryFilter;
    const matchesSearch =
      !searchQuery.trim() ||
      vid.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      vid.category.includes(searchQuery);
    return matchesCategory && matchesSearch;
  });

  return (
    <section style={getIdentityInlineStyle(identity)} className="space-y-6">
      {/* Studio Header Bar */}
      <div
        className={`border p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${surfaceClasses} ${radiusClass}`}
      >
        <div>
          <h1 className="text-xl font-bold">{identity.interfaceTitle}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            أضف الفيديوهات المجانية، رتب أولوية البث التلقائي، وتحكم بالشعار والشريط الإخباري وساعات العواصم.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleAutoAdvance}
            style={
              autoAdvance
                ? { backgroundColor: identity.accentColor, color: '#ffffff' }
                : undefined
            }
            className={`px-4 py-2 text-xs sm:text-sm font-semibold border border-slate-300 dark:border-slate-700 transition-colors whitespace-nowrap shrink-0 ${btnRadiusClass} ${
              !autoAdvance ? 'bg-transparent text-slate-700 dark:text-slate-200' : ''
            }`}
          >
            {autoAdvance ? 'التشغيل التلقائي المنظم: نشط' : 'تفعيل التشغيل التلقائي'}
          </button>
        </div>
      </div>

      {/* Main Grid: Add Video + Playlist Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Add New Video Form */}
        <div className={`lg:col-span-5 border p-5 space-y-4 ${surfaceClasses} ${radiusClass}`}>
          <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <FileVideo className="w-5 h-5" style={{ color: identity.accentColor }} />
            <h2 className="text-base font-bold">إضافة فيديو إلى مكتبة البث</h2>
          </div>

          <form onSubmit={handleCreateVideo} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                عنوان البرنامج أو الفيديو
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="مثال: تقرير خاص عن الطاقة المتجددة"
                className={`w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 focus:outline-none focus:ring-2 ${btnRadiusClass}`}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                  التصنيف
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as VideoItem['category'])}
                  className={`w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 ${btnRadiusClass}`}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                  ترخيص الحقوق
                </label>
                <select
                  value={newLicense}
                  onChange={(e) => setNewLicense(e.target.value as VideoLicense)}
                  className={`w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 ${btnRadiusClass}`}
                >
                  {LICENSES.map((lic) => (
                    <option key={lic} value={lic}>
                      {lic}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                  المدة (بالدقائق)
                </label>
                <input
                  type="number"
                  min={1}
                  max={360}
                  value={newDurationMin}
                  onChange={(e) => setNewDurationMin(e.target.value)}
                  className={`w-full px-3 py-2 text-sm font-mono-tabular bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 ${btnRadiusClass}`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                  صورة الخلفية الافتراضية
                </label>
                <select
                  value={newThumbnailUrl}
                  onChange={(e) => setNewThumbnailUrl(e.target.value)}
                  className={`w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 ${btnRadiusClass}`}
                >
                  {DEFAULT_BACKDROPS.map((bg) => (
                    <option key={bg.url} value={bg.url}>
                      {bg.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                مصدر البث أو الملف (M3U8 · يوتيوب لايف · ملف محلي)
              </label>

              <div className="grid grid-cols-3 gap-1.5 bg-slate-100 dark:bg-slate-950 p-1 rounded-lg border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setStreamMode('hls-m3u8');
                    setStreamError('');
                  }}
                  className={`flex items-center justify-center gap-1 py-1.5 px-2 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                    streamMode === 'hls-m3u8'
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Radio className="w-3 h-3 shrink-0" />
                  <span>رابط M3U8</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStreamMode('youtube-live');
                    setStreamError('');
                  }}
                  className={`flex items-center justify-center gap-1 py-1.5 px-2 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                    streamMode === 'youtube-live'
                      ? 'bg-red-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Link2 className="w-3 h-3 shrink-0" />
                  <span>يوتيوب لايف</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStreamMode('file');
                    setStreamError('');
                  }}
                  className={`flex items-center justify-center gap-1 py-1.5 px-2 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap ${
                    streamMode === 'file'
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Upload className="w-3 h-3 shrink-0" />
                  <span>ملف / MP4</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                {streamMode === 'file' && (
                  <>
                    <input
                      ref={videoFileInputRef}
                      type="file"
                      accept="video/*,audio/*"
                      onChange={handleVideoFileUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => videoFileInputRef.current?.click()}
                      className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-700 whitespace-nowrap shrink-0 ${btnRadiusClass}`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>رفع وسائط</span>
                    </button>
                  </>
                )}
                <input
                  type="url"
                  dir="ltr"
                  value={uploadedFileName ? `ملف مرفوع: ${uploadedFileName}` : newVideoUrl}
                  onChange={(e) => {
                    const val = e.target.value;
                    setUploadedFileName('');
                    setNewVideoUrl(val);
                    setStreamError('');
                    if (extractYouTubeTarget(val)) {
                      setStreamMode('youtube-live');
                    } else if (isM3u8Url(val)) {
                      setStreamMode('hls-m3u8');
                    }
                  }}
                  placeholder={
                    streamMode === 'hls-m3u8'
                      ? 'https://example.com/live/channel.m3u8'
                      : streamMode === 'youtube-live'
                      ? 'https://www.youtube.com/live/... أو watch?v=...'
                      : 'https://.../stream.mp4'
                  }
                  className={`flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 ${btnRadiusClass}`}
                />
              </div>

              {newVideoUrl.trim() && !uploadedFileName && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {extractYouTubeTarget(newVideoUrl)
                    ? 'تم التعرف على رابط يوتيوب لايف تلقائياً.'
                    : isM3u8Url(newVideoUrl) || streamMode === 'hls-m3u8'
                    ? 'سيتم التشغيل عبر مشغل البث المباشر HLS (.m3u8).'
                    : 'سيتم التشغيل كملف وسائط مباشر.'}
                </p>
              )}

              {streamError && (
                <p className="text-[11px] font-semibold text-red-600 dark:text-red-400">
                  {streamError}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-300">
                وصف مختصر للبرنامج
              </label>
              <textarea
                rows={2}
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="نبذة تظهر للمشاهدين أسفل شاشة البث..."
                className={`w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 ${btnRadiusClass}`}
              />
            </div>

            <button
              type="submit"
              style={{ backgroundColor: identity.accentColor }}
              className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity ${btnRadiusClass}`}
            >
              <Plus className="w-4 h-4" />
              <span>إضافة وإدراج في البث التلقائي</span>
            </button>
          </form>
        </div>

        {/* Video Library & Queue Table */}
        <div className={`lg:col-span-7 border p-5 space-y-4 ${surfaceClasses} ${radiusClass}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-bold">قائمة الفيديوهات والترتيب التلقائي</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                رتب تسلسل العرض واضغط «بث الآن» للتحويل الفوري على الهواء
              </p>
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث في المكتبة..."
                className={`w-full pr-9 pl-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 ${btnRadiusClass}`}
              />
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {(['الكل', ...CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                style={
                  categoryFilter === cat
                    ? { backgroundColor: identity.accentColor, color: '#ffffff' }
                    : undefined
                }
                className={`px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${btnRadiusClass} ${
                  categoryFilter === cat
                    ? ''
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {filteredVideos.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-300 dark:border-slate-700 rounded-lg">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                لا توجد فيديوهات مطابقة للبحث الحالي.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredVideos.map((vid) => {
                const actualIdx = videos.findIndex((item) => item.id === vid.id);
                const isLive = actualIdx === currentVideoIndex;

                return (
                  <div
                    key={vid.id}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isCompactDensity ? 'py-2.5' : 'py-3.5'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={vid.thumbnailUrl}
                        alt={vid.title}
                        referrerPolicy="no-referrer"
                        className="w-20 h-12 rounded-md object-cover bg-slate-800 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                          <span
                            className="font-semibold"
                            style={isLive ? { color: identity.accentColor } : undefined}
                          >
                            {isLive ? 'على الهواء الآن' : `ترتيب #${actualIdx + 1}`}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{vid.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {vid.sourceType === 'hls-m3u8'
                              ? 'بث M3U8'
                              : vid.sourceType === 'youtube-live'
                              ? 'يوتيوب لايف'
                              : vid.license}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">
                            {vid.isLiveStream ? 'بث حي' : formatDuration(vid.durationSec)}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold truncate mt-0.5">{vid.title}</h3>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onMoveVideo(actualIdx, 'up')}
                        disabled={actualIdx === 0}
                        className={`p-1.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 ${btnRadiusClass}`}
                        title="تحريك للأعلى"
                        aria-label="تحريك للأعلى"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveVideo(actualIdx, 'down')}
                        disabled={actualIdx === videos.length - 1}
                        className={`p-1.5 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 ${btnRadiusClass}`}
                        title="تحريك للأسفل"
                        aria-label="تحريك للأسفل"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onPlayVideoNow(actualIdx)}
                        style={
                          isLive
                            ? { backgroundColor: identity.accentColor, color: '#ffffff' }
                            : undefined
                        }
                        className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 ${btnRadiusClass}`}
                      >
                        <Play className="w-3 h-3" />
                        <span>{isLive ? 'يبث الآن' : 'بث الآن'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteVideo(vid.id)}
                        disabled={videos.length <= 1}
                        className={`p-1.5 text-red-600 dark:text-red-400 border border-slate-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-30 ${btnRadiusClass}`}
                        title="حذف الفيديو"
                        aria-label="حذف الفيديو"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Logo Overlay + News Ticker & Regional Clocks Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Channel Logo Manager */}
        <div className={`lg:col-span-5 border p-5 space-y-4 ${surfaceClasses} ${radiusClass}`}>
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <ImagePlus className="w-5 h-5" style={{ color: identity.accentColor }} />
              <h2 className="text-base font-bold">شعار القناة على البث</h2>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={logoConfig.enabled}
                onChange={(e) => onUpdateLogo({ ...logoConfig, enabled: e.target.checked })}
                className="accent-amber-600 w-4 h-4"
              />
              <span>إظهار الشعار</span>
            </label>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-20 h-16 rounded-lg border border-slate-300 dark:border-slate-700 overflow-hidden bg-slate-900 shrink-0 flex items-center justify-center p-1">
              {logoConfig.imageUrl ? (
                <img
                  src={logoConfig.imageUrl}
                  alt={logoConfig.channelShortName}
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-full object-contain"
                />
              ) : (
                <ImagePlus className="w-6 h-6 text-slate-400" />
              )}
            </div>

            <div className="flex-1 space-y-2">
              <input
                ref={logoFileInputRef}
                type="file"
                accept="image/*"
                onChange={handleLogoFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => logoFileInputRef.current?.click()}
                style={{ backgroundColor: identity.accentColor }}
                className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 ${btnRadiusClass}`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>إضافة شعار من جهازك</span>
              </button>
              <select
                value={logoConfig.aspectRatio ?? 'auto'}
                onChange={(e) =>
                  onUpdateLogo({
                    ...logoConfig,
                    aspectRatio: e.target.value as LogoAspectRatio,
                  })
                }
                className={`w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 ${btnRadiusClass}`}
                aria-label="نسبة أبعاد الشعار"
              >
                <option value="auto">الأبعاد التلقائية (9:16 إلى 16:9)</option>
                <option value="9:16">9:16 (عمودي طويل)</option>
                <option value="3:4">3:4 (عمودي)</option>
                <option value="1:1">1:1 (مربع)</option>
                <option value="4:3">4:3 (قياسي)</option>
                <option value="16:9">16:9 (عريض أفقي)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-400">
                موقع الشعار على الشاشة
              </label>
              <select
                value={logoConfig.position}
                onChange={(e) =>
                  onUpdateLogo({ ...logoConfig, position: e.target.value as LogoPosition })
                }
                className={`w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 ${btnRadiusClass}`}
              >
                <option value="top-left">أعلى اليسار</option>
                <option value="top-right">أعلى اليمين</option>
                <option value="bottom-left">أسفل اليسار</option>
                <option value="bottom-right">أسفل اليمين</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5 text-slate-600 dark:text-slate-400">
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
              الشفافية ({Math.round(logoConfig.opacity * 100)}%)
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

          {/* Screen Badge Text ("مباشر" / "بث تجريبي") & Position */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">نص حالة البث على الشاشة</span>
              <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={screenBadge.enabled}
                  onChange={(e) =>
                    onUpdateScreenBadge({ ...screenBadge, enabled: e.target.checked })
                  }
                  className="accent-amber-600 w-4 h-4"
                />
                <span>إظهار النص</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onUpdateScreenBadge({ ...screenBadge, enabled: true, text: 'مباشر' })
                }
                className={`px-3 py-1.5 text-xs font-semibold border transition-colors ${btnRadiusClass} ${
                  screenBadge.enabled && screenBadge.text === 'مباشر'
                    ? 'bg-red-600 text-white border-red-600'
                    : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                إضافة كلمة «مباشر»
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateScreenBadge({ ...screenBadge, enabled: true, text: 'بث تجريبي' })
                }
                className={`px-3 py-1.5 text-xs font-semibold border transition-colors ${btnRadiusClass} ${
                  screenBadge.enabled && screenBadge.text === 'بث تجريبي'
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                إضافة كلمة «بث تجريبي»
              </button>

              <button
                type="button"
                onClick={() =>
                  onUpdateScreenBadge({ ...screenBadge, showBox: !screenBadge.showBox })
                }
                className={`px-3 py-1.5 text-xs font-semibold border transition-colors ${btnRadiusClass} ${
                  !screenBadge.showBox
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                    : 'border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {screenBadge.showBox ? 'إزالة المربع من النص' : 'إظهار المربع حول النص'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                  placeholder="مثال: مباشر أو بث تجريبي"
                  className={`w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 ${btnRadiusClass}`}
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
                  className={`w-full px-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 ${btnRadiusClass}`}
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
        </div>

        {/* News Ticker & 4-City Clock Settings */}
        <div className={`lg:col-span-7 border p-5 space-y-4 ${surfaceClasses} ${radiusClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Newspaper className="w-5 h-5" style={{ color: identity.accentColor }} />
              <h2 className="text-base font-bold">الشريط الأحمر والأزرق والساعات المباشرة</h2>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={tickerConfig.breakingEnabled}
                  onChange={(e) =>
                    onUpdateTicker({ ...tickerConfig, breakingEnabled: e.target.checked })
                  }
                  className="accent-red-600 w-4 h-4"
                />
                <span className="text-red-600 dark:text-red-400">الشريط الأحمر (عاجل)</span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={tickerConfig.enabled}
                  onChange={(e) =>
                    onUpdateTicker({ ...tickerConfig, enabled: e.target.checked })
                  }
                  className="accent-blue-600 w-4 h-4"
                />
                <span className="text-blue-600 dark:text-blue-400">الشريط الأزرق (الأخبار)</span>
              </label>
            </div>
          </div>

          {/* Add News Item */}
          <form onSubmit={handleAddTickerItem} className="flex flex-col sm:flex-row gap-2">
            <select
              value={tickerLabel}
              onChange={(e) => setTickerLabel(e.target.value as TickerItem['label'])}
              className={`px-3 py-2 text-xs font-semibold bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 ${btnRadiusClass}`}
            >
              <option value="عاجل">عاجل (الشريط الأحمر)</option>
              <option value="أخبار">أخبار (الشريط الأزرق)</option>
              <option value="ثقافة">ثقافة (الشريط الأزرق)</option>
              <option value="اقتصاد">اقتصاد (الشريط الأزرق)</option>
              <option value="تقنية">تقنية (الشريط الأزرق)</option>
            </select>
            <input
              type="text"
              value={tickerText}
              onChange={(e) => setTickerText(e.target.value)}
              placeholder="اكتب نص الخبر العاجل أو الإخباري..."
              className={`flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 ${btnRadiusClass}`}
            />
            <button
              type="submit"
              style={{ backgroundColor: identity.accentColor }}
              className={`px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:opacity-90 ${btnRadiusClass}`}
            >
              إضافة خبر
            </button>
          </form>

          {/* Bar Labels & Speed */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block text-[11px] font-semibold text-red-600 dark:text-red-400 mb-1">
                عنوان الشريط الأحمر
              </label>
              <input
                type="text"
                value={tickerConfig.breakingBadgeText}
                onChange={(e) =>
                  onUpdateTicker({ ...tickerConfig, breakingBadgeText: e.target.value })
                }
                className={`w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 ${btnRadiusClass}`}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-blue-600 dark:text-blue-400 mb-1">
                عنوان الشريط الأزرق
              </label>
              <input
                type="text"
                value={tickerConfig.newsBadgeText}
                onChange={(e) =>
                  onUpdateTicker({ ...tickerConfig, newsBadgeText: e.target.value })
                }
                className={`w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 ${btnRadiusClass}`}
              />
            </div>

            <div className="flex flex-col justify-between p-2 rounded-lg border border-slate-200 dark:border-slate-800">
              <span>سرعة الحركة ({tickerConfig.speedSec} ثانية)</span>
              <input
                type="range"
                min={18}
                max={60}
                value={tickerConfig.speedSec}
                onChange={(e) =>
                  onUpdateTicker({ ...tickerConfig, speedSec: Number(e.target.value) })
                }
                className="w-full accent-amber-600"
              />
            </div>
          </div>

          {/* News Ticker Resize Slider + Shape Style + Liquid Glass */}
          <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold">تكبير وتصغير الشريط الإخباري</span>
              <span className="font-mono-tabular font-semibold text-blue-600 dark:text-blue-400">
                {tickerConfig.tickerScale ?? 100}%
              </span>
            </div>
            <BlueRangeSlider
              value={tickerConfig.tickerScale ?? 100}
              min={30}
              max={145}
              onChange={(val) =>
                onUpdateTicker({ ...tickerConfig, tickerScale: val })
              }
              ariaLabel="تكبير وتصغير الشريط الإخباري"
            />
            <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold">شكل الشريط:</span>
                {(
                  [
                    { value: 'capsule', label: 'دائري (كبسولة)' },
                    { value: 'square', label: 'مربع (حواف مستقيمة)' },
                  ] as { value: TickerStyle; label: string }[]
                ).map((opt) => {
                  const active = (tickerConfig.tickerStyle ?? 'capsule') === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        onUpdateTicker({ ...tickerConfig, tickerStyle: opt.value })
                      }
                      className={`px-2.5 py-1 text-[11px] font-semibold border transition-colors ${btnRadiusClass} ${
                        active
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() =>
                  onUpdateTicker({
                    ...tickerConfig,
                    liquidGlass: !tickerConfig.liquidGlass,
                  })
                }
                className={`flex items-center gap-1.5 px-3 py-1 text-[11px] font-semibold border transition-all ${btnRadiusClass} ${
                  tickerConfig.liquidGlass
                    ? 'bg-sky-600 text-white border-sky-400 shadow-sm'
                    : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Liquid Glass</span>
              </button>
            </div>

            {/* News Ticker Color Customization */}
            <div className="pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 font-semibold">
                  <Palette className="w-3.5 h-3.5 text-amber-500" />
                  <span>تخصيص لون الشريط الإخباري</span>
                </div>
                {tickerConfig.useCustomColors && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateTicker({
                        ...tickerConfig,
                        useCustomColors: false,
                        breakingColor: '#b91c1c',
                        newsColor: '#1d4ed8',
                        textColor: '#ffffff',
                      })
                    }
                    className={`flex items-center gap-1 px-2 py-1 text-[11px] font-semibold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 ${btnRadiusClass}`}
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>استعادة الافتراضي</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <label className={`flex items-center justify-between gap-2 px-2.5 py-1.5 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 cursor-pointer ${btnRadiusClass}`}>
                  <div>
                    <div className="text-[11px] font-semibold">شريط العاجل</div>
                    <div className="font-mono-tabular text-[10px] text-slate-500 dark:text-slate-400">
                      {(tickerConfig.breakingColor || '#b91c1c').toUpperCase()}
                    </div>
                  </div>
                  <input
                    type="color"
                    value={tickerConfig.breakingColor || '#b91c1c'}
                    onChange={(e) =>
                      onUpdateTicker({
                        ...tickerConfig,
                        useCustomColors: true,
                        breakingColor: e.target.value,
                      })
                    }
                    className="w-8 h-6 rounded border border-slate-300 dark:border-slate-700 bg-transparent cursor-pointer"
                  />
                </label>

                <label className={`flex items-center justify-between gap-2 px-2.5 py-1.5 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 cursor-pointer ${btnRadiusClass}`}>
                  <div>
                    <div className="text-[11px] font-semibold">شريط الأخبار</div>
                    <div className="font-mono-tabular text-[10px] text-slate-500 dark:text-slate-400">
                      {(tickerConfig.newsColor || '#1d4ed8').toUpperCase()}
                    </div>
                  </div>
                  <input
                    type="color"
                    value={tickerConfig.newsColor || '#1d4ed8'}
                    onChange={(e) =>
                      onUpdateTicker({
                        ...tickerConfig,
                        useCustomColors: true,
                        newsColor: e.target.value,
                      })
                    }
                    className="w-8 h-6 rounded border border-slate-300 dark:border-slate-700 bg-transparent cursor-pointer"
                  />
                </label>

                <label className={`flex items-center justify-between gap-2 px-2.5 py-1.5 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 cursor-pointer ${btnRadiusClass}`}>
                  <div>
                    <div className="text-[11px] font-semibold">لون النص</div>
                    <div className="font-mono-tabular text-[10px] text-slate-500 dark:text-slate-400">
                      {(tickerConfig.textColor || '#ffffff').toUpperCase()}
                    </div>
                  </div>
                  <input
                    type="color"
                    value={tickerConfig.textColor || '#ffffff'}
                    onChange={(e) =>
                      onUpdateTicker({
                        ...tickerConfig,
                        useCustomColors: true,
                        textColor: e.target.value,
                      })
                    }
                    className="w-8 h-6 rounded border border-slate-300 dark:border-slate-700 bg-transparent cursor-pointer"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {TICKER_COLOR_PRESETS.map((preset) => {
                  const isSelected =
                    (preset.id === 'classic-broadcast' && !tickerConfig.useCustomColors) ||
                    (tickerConfig.useCustomColors &&
                      (tickerConfig.breakingColor || '#b91c1c').toLowerCase() ===
                        preset.breakingColor &&
                      (tickerConfig.newsColor || '#1d4ed8').toLowerCase() ===
                        preset.newsColor &&
                      (tickerConfig.textColor || '#ffffff').toLowerCase() ===
                        preset.textColor);
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onUpdateTicker({
                          ...tickerConfig,
                          useCustomColors: preset.id !== 'classic-broadcast',
                          breakingColor: preset.breakingColor,
                          newsColor: preset.newsColor,
                          textColor: preset.textColor,
                        })
                      }
                      className={`flex items-center gap-1.5 px-2 py-1 text-[11px] font-semibold border transition-colors ${btnRadiusClass} ${
                        isSelected
                          ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-amber-500'
                          : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/40"
                        style={{ backgroundColor: preset.breakingColor }}
                      />
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/40"
                        style={{ backgroundColor: preset.newsColor }}
                      />
                      <span>{preset.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="max-h-44 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg px-3">
            {tickerConfig.items.map((item) => {
              const isEditing = editingTickerId === item.id;
              return (
                <div key={item.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                  {isEditing ? (
                    <div className="flex-1 flex items-center gap-1.5">
                      <input
                        type="text"
                        value={editingTickerText}
                        onChange={(e) => setEditingTickerText(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            saveEditedTickerItem(item.id);
                          } else if (e.key === 'Escape') {
                            setEditingTickerId(null);
                          }
                        }}
                        className={`flex-1 px-2.5 py-1 text-xs bg-slate-50 dark:bg-slate-950 border border-blue-500 focus:outline-none ${btnRadiusClass}`}
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => saveEditedTickerItem(item.id)}
                        className="p-1 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 rounded"
                        aria-label="حفظ النص"
                        title="حفظ"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingTickerId(null)}
                        className="p-1 text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 rounded"
                        aria-label="إلغاء التعديل"
                        title="إلغاء"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <label className="flex items-center gap-2 min-w-0 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.active}
                          onChange={() => toggleTickerItem(item.id)}
                          className="accent-amber-600 shrink-0"
                        />
                        <span className="font-bold text-amber-600 dark:text-amber-400 shrink-0">
                          [{item.label}]
                        </span>
                        <span className={`truncate ${!item.active ? 'line-through opacity-50' : ''}`}>
                          {item.text}
                        </span>
                      </label>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTickerId(item.id);
                            setEditingTickerText(item.text);
                          }}
                          className="flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded"
                          aria-label="تعديل النص"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>تعديل النص</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTickerItem(item.id)}
                          className="text-red-500 hover:text-red-600 p-1 shrink-0"
                          aria-label="حذف الخبر"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          {/* 4-City Clock Customization */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold">
                <Clock className="w-4 h-4" style={{ color: identity.accentColor }} />
                <span>توقيت العواصم على البث (عمّان · القاهرة · القدس · بغداد)</span>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={clockConfig.format24h}
                    onChange={(e) =>
                      onUpdateClock({ ...clockConfig, format24h: e.target.checked })
                    }
                    className="accent-amber-600"
                  />
                  <span>نظام 24 ساعة</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={clockConfig.showSeconds}
                    onChange={(e) =>
                      onUpdateClock({ ...clockConfig, showSeconds: e.target.checked })
                    }
                    className="accent-amber-600"
                  />
                  <span>إظهار الثواني</span>
                </label>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {(Object.keys(REGIONAL_CITIES) as RegionalCityId[]).map((cityId) => {
                const selected = clockConfig.cities.includes(cityId);
                return (
                  <button
                    key={cityId}
                    type="button"
                    onClick={() => toggleCity(cityId)}
                    style={
                      selected
                        ? { backgroundColor: identity.accentColor, color: '#ffffff' }
                        : undefined
                    }
                    className={`px-3 py-1.5 text-xs font-semibold border border-slate-300 dark:border-slate-700 transition-colors ${btnRadiusClass} ${
                      !selected ? 'text-slate-600 dark:text-slate-300' : ''
                    }`}
                  >
                    {REGIONAL_CITIES[cityId].nameAr}
                  </button>
                );
              })}
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                نمط الساعة داخل الشريط:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { value: 'auto', label: 'تلقائي (سطر واحد عند 30%)' },
                    { value: 'inline', label: 'سطر واحد (عمان 02:00)' },
                    { value: 'stacked', label: 'عمودي (سطرين)' },
                  ] as { value: ClockTickerLayout; label: string }[]
                ).map((opt) => {
                  const active = (clockConfig.tickerLayout ?? 'auto') === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        onUpdateClock({ ...clockConfig, tickerLayout: opt.value })
                      }
                      className={`px-2.5 py-1 text-[11px] font-semibold border transition-colors ${btnRadiusClass} ${
                        active
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
