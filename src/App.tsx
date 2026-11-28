import { SetStateAction, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import {
  Bell,
  Check,
  ImagePlus,
  Moon,
  Newspaper,
  Pencil,
  PlusCircle,
  Radio,
  Share2,
  Sun,
  Tv,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { AccountModal } from './components/AccountModal';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { BroadcastPlayer } from './components/BroadcastPlayer';
import { ChannelManagerModal } from './components/ChannelManagerModal';
import { IdentityCustomizerView } from './components/IdentityCustomizerView';
import { LiveDirectoryEntry, LiveDirectoryView } from './components/LiveDirectoryView';
import { LogoQuickModal } from './components/LogoQuickModal';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { RegionalClocks } from './components/RegionalClocks';
import { ScheduleManager } from './components/ScheduleManager';
import { SocialShareModal } from './components/SocialShareModal';
import { StudioControlPanel } from './components/StudioControlPanel';
import { auth } from './firebase';
import {
  channelRecordToBroadcastChannel,
  deletePublishedChannel,
  fetchBroadcasterProfile,
  subscribeLiveChannels,
  subscribeMyChannels,
  upsertPublishedChannel,
} from './services/channelSyncService';
import {
  createDefaultChannel,
  DEFAULT_IDENTITIES,
  INITIAL_CHANNELS,
  INITIAL_CLOCK_CONFIG,
  INITIAL_LOGO,
  INITIAL_NOTIFICATIONS,
  INITIAL_NOTIFICATION_RULES,
  INITIAL_SCHEDULE,
  INITIAL_SCREEN_BADGE,
  INITIAL_SCREEN_TEXT,
  INITIAL_TICKER,
  INITIAL_VIDEOS,
} from './data/initialChannelData';
import {
  AllInterfaceIdentities,
  BroadcastChannel,
  BroadcasterProfile,
  ChannelKind,
  ChannelNotification,
  ClockConfig,
  InterfaceId,
  LogoConfig,
  NotificationRule,
  PublishedChannelRecord,
  QualityOption,
  ScheduleSlot,
  ScreenBadgeConfig,
  ScreenTextConfig,
  TickerConfig,
  VideoItem,
} from './types/channel';

type WorkspaceTab = InterfaceId | 'directory' | 'identity';

const LEGACY_STORAGE_KEY = 'madar_free_tv_state_v1';
const CHANNELS_STORAGE_KEY = 'madar_free_tv_channels_v2';

interface SavedChannelsPayload {
  isDark?: boolean;
  activeChannelId?: string;
  channels?: BroadcastChannel[];
}

function hydrateInitialMultiChannelState(): {
  isDark: boolean;
  activeChannelId: string;
  channels: BroadcastChannel[];
} {
  try {
    const rawV2 = localStorage.getItem(CHANNELS_STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as SavedChannelsPayload;
      if (Array.isArray(parsed.channels) && parsed.channels.length > 0) {
        const sanitizedChannels = parsed.channels.map((ch) => {
          const legacyBadge = ch.screenBadge as unknown as { position?: string } | undefined;
          const safePosition: ScreenBadgeConfig['position'] =
            !legacyBadge?.position || legacyBadge.position === 'top-right'
              ? 'below-logo'
              : (legacyBadge.position as ScreenBadgeConfig['position']);

          return {
            ...createDefaultChannel({
              id: ch.id,
              name: ch.name,
              kind: ch.kind || 'digital-tv',
              frequencyOrHandle: ch.frequencyOrHandle,
              category: ch.category,
            }),
            ...ch,
            tickerConfig: { ...INITIAL_TICKER, ...ch.tickerConfig },
            logoConfig: { ...INITIAL_LOGO, ...ch.logoConfig },
            screenBadge: {
              ...INITIAL_SCREEN_BADGE,
              ...ch.screenBadge,
              position: safePosition,
              showBox: ch.screenBadge?.showBox ?? true,
            },
            screenText: { ...INITIAL_SCREEN_TEXT, ...ch.screenText },
            clockConfig: { ...INITIAL_CLOCK_CONFIG, ...ch.clockConfig },
            identities: ch.identities || DEFAULT_IDENTITIES,
            radioGrayBackground: ch.radioGrayBackground ?? ch.kind === 'radio',
            radioCenterLogo: ch.radioCenterLogo ?? ch.kind === 'radio',
          };
        });
        const validActiveId = sanitizedChannels.some((c) => c.id === parsed.activeChannelId)
          ? (parsed.activeChannelId as string)
          : sanitizedChannels[0].id;
        return {
          isDark: parsed.isDark ?? true,
          activeChannelId: validActiveId,
          channels: sanitizedChannels,
        };
      }
    }

    // One-time migration from v1 single-channel storage if present
    const rawV1 = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawV1) {
      const legacy = JSON.parse(rawV1) as Record<string, unknown>;
      const legacyBadge = (legacy.screenBadge || {}) as Omit<
        Partial<ScreenBadgeConfig>,
        'position'
      > & {
        position?: string;
      };
      const safePosition: ScreenBadgeConfig['position'] =
        legacyBadge.position === 'top-right' || !legacyBadge.position
          ? 'below-logo'
          : (legacyBadge.position as ScreenBadgeConfig['position']);

      const migratedMain: BroadcastChannel = {
        ...INITIAL_CHANNELS[0],
        videos: (legacy.videos as VideoItem[]) || INITIAL_VIDEOS,
        schedule: (legacy.schedule as ScheduleSlot[]) || INITIAL_SCHEDULE,
        tickerConfig: {
          ...INITIAL_TICKER,
          ...((legacy.tickerConfig as Partial<TickerConfig>) || {}),
        },
        logoConfig: {
          ...INITIAL_LOGO,
          ...((legacy.logoConfig as Partial<LogoConfig>) || {}),
        },
        screenBadge: {
          ...INITIAL_SCREEN_BADGE,
          ...legacyBadge,
          position: legacyBadge.position ? safePosition : INITIAL_SCREEN_BADGE.position,
          showBox: legacyBadge.showBox ?? true,
        },
        screenText: {
          ...INITIAL_SCREEN_TEXT,
          ...((legacy.screenText as Partial<ScreenTextConfig>) || {}),
        },
        clockConfig: {
          ...INITIAL_CLOCK_CONFIG,
          ...((legacy.clockConfig as Partial<ClockConfig>) || {}),
        },
        identities: (legacy.identities as AllInterfaceIdentities) || DEFAULT_IDENTITIES,
      };
      return {
        isDark: typeof legacy.isDark === 'boolean' ? legacy.isDark : true,
        activeChannelId: migratedMain.id,
        channels: [migratedMain, INITIAL_CHANNELS[1]],
      };
    }
  } catch {
    // Fallback to clean initial channels
  }

  return {
    isDark: true,
    activeChannelId: INITIAL_CHANNELS[0].id,
    channels: INITIAL_CHANNELS,
  };
}

function resolveAction<T>(prev: T, next: SetStateAction<T>): T {
  return typeof next === 'function' ? (next as (p: T) => T)(prev) : next;
}

export default function App() {
  const [initialBootstrap] = useState(() => hydrateInitialMultiChannelState());
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('broadcast');
  const [isDark, setIsDark] = useState<boolean>(initialBootstrap.isDark);
  const [channels, setChannels] = useState<BroadcastChannel[]>(initialBootstrap.channels);
  const [activeChannelId, setActiveChannelId] = useState<string>(
    initialBootstrap.activeChannelId
  );

  const activeChannel =
    channels.find((c) => c.id === activeChannelId) ?? channels[0] ?? INITIAL_CHANNELS[0];

  const updateActiveChannel = (updater: (channel: BroadcastChannel) => BroadcastChannel) => {
    setChannels((prev) =>
      prev.map((ch) => (ch.id === activeChannel.id ? updater(ch) : ch))
    );
  };

  // Channel-scoped state projections & setters
  const {
    videos,
    schedule,
    tickerConfig,
    logoConfig,
    screenBadge,
    screenText,
    clockConfig,
    identities,
    currentVideoIndex,
    isPlaying,
    autoAdvance,
    quality,
    viewerCount,
  } = activeChannel;

  const setVideos = (next: SetStateAction<VideoItem[]>) =>
    updateActiveChannel((ch) => ({ ...ch, videos: resolveAction(ch.videos, next) }));
  const setSchedule = (next: SetStateAction<ScheduleSlot[]>) =>
    updateActiveChannel((ch) => ({ ...ch, schedule: resolveAction(ch.schedule, next) }));
  const setTickerConfig = (next: SetStateAction<TickerConfig>) =>
    updateActiveChannel((ch) => ({
      ...ch,
      tickerConfig: resolveAction(ch.tickerConfig, next),
    }));
  const setLogoConfig = (next: SetStateAction<LogoConfig>) =>
    updateActiveChannel((ch) => ({
      ...ch,
      logoConfig: resolveAction(ch.logoConfig, next),
    }));
  const setScreenBadge = (next: SetStateAction<ScreenBadgeConfig>) =>
    updateActiveChannel((ch) => ({
      ...ch,
      screenBadge: resolveAction(ch.screenBadge, next),
    }));
  const setScreenText = (next: SetStateAction<ScreenTextConfig>) =>
    updateActiveChannel((ch) => ({
      ...ch,
      screenText: resolveAction(ch.screenText, next),
    }));
  const setClockConfig = (next: SetStateAction<ClockConfig>) =>
    updateActiveChannel((ch) => ({
      ...ch,
      clockConfig: resolveAction(ch.clockConfig, next),
    }));
  const setIdentities = (next: SetStateAction<AllInterfaceIdentities>) =>
    updateActiveChannel((ch) => ({
      ...ch,
      identities: resolveAction(ch.identities, next),
    }));
  const setCurrentVideoIndex = (next: SetStateAction<number>) =>
    updateActiveChannel((ch) => ({
      ...ch,
      currentVideoIndex: resolveAction(ch.currentVideoIndex, next),
    }));
  const setIsPlaying = (next: SetStateAction<boolean>) =>
    updateActiveChannel((ch) => ({ ...ch, isPlaying: resolveAction(ch.isPlaying, next) }));
  const setAutoAdvance = (next: SetStateAction<boolean>) =>
    updateActiveChannel((ch) => ({
      ...ch,
      autoAdvance: resolveAction(ch.autoAdvance, next),
    }));
  const setQuality = (next: QualityOption) =>
    updateActiveChannel((ch) => ({ ...ch, quality: next }));

  const [notifications, setNotifications] = useState<ChannelNotification[]>(
    INITIAL_NOTIFICATIONS
  );
  const [notificationRules, setNotificationRules] = useState<NotificationRule[]>(
    INITIAL_NOTIFICATION_RULES
  );
  const [shareCount, setShareCount] = useState(0);

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [broadcasterProfile, setBroadcasterProfile] = useState<BroadcasterProfile | null>(null);
  const [publishedChannels, setPublishedChannels] = useState<PublishedChannelRecord[]>([]);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [pendingOpenChannelAfterAccount, setPendingOpenChannelAfterAccount] = useState(false);

  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isLogoModalOpen, setIsLogoModalOpen] = useState(false);
  const [isChannelModalOpen, setIsChannelModalOpen] = useState(false);
  const [isRenamingChannel, setIsRenamingChannel] = useState(false);
  const [renameChannelName, setRenameChannelName] = useState('');
  const [renameChannelFreq, setRenameChannelFreq] = useState('');
  const [toastMessage, setToastMessage] = useState<{
    title: string;
    body: string;
  } | null>(null);

  // Sync Tailwind dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  // Persist multi-channel configuration safely
  useEffect(() => {
    try {
      const serializableChannels = channels.map((ch) => ({
        ...ch,
        videos: ch.videos.map((v) =>
          v.videoUrl?.startsWith('blob:') ? { ...v, videoUrl: undefined } : v
        ),
      }));
      localStorage.setItem(
        CHANNELS_STORAGE_KEY,
        JSON.stringify({
          isDark,
          activeChannelId,
          channels: serializableChannels,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [isDark, activeChannelId, channels]);

  // Subscribe to published live TV & Radio channels directory
  useEffect(() => {
    const unsubscribe = subscribeLiveChannels((records) => {
      setPublishedChannels(records);
    });
    return () => unsubscribe();
  }, []);

  // Sync Firebase Auth state, broadcaster profile & owned remote channels
  useEffect(() => {
    let unsubscribeMyChannels: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      if (unsubscribeMyChannels) {
        unsubscribeMyChannels();
        unsubscribeMyChannels = null;
      }

      if (!user) {
        setBroadcasterProfile(null);
        return;
      }

      try {
        const profile = await fetchBroadcasterProfile(user.uid);
        setBroadcasterProfile(profile);
      } catch {
        setBroadcasterProfile(null);
      }

      unsubscribeMyChannels = subscribeMyChannels(user.uid, (myRecords) => {
        if (myRecords.length === 0) return;
        setChannels((prev) => {
          const existingIds = new Set(prev.map((c) => c.id));
          const missing = myRecords
            .filter((rec) => !existingIds.has(rec.id))
            .map((rec) => channelRecordToBroadcastChannel(rec));
          if (missing.length === 0) return prev;
          return [...prev, ...missing];
        });
      });
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeMyChannels) unsubscribeMyChannels();
    };
  }, []);

  // Subtle live viewer/listener fluctuation on active channel
  useEffect(() => {
    if (!isPlaying) return;
    const t = window.setInterval(() => {
      setChannels((prev) =>
        prev.map((ch) => {
          if (ch.id !== activeChannel.id) return ch;
          const delta = Math.floor(Math.random() * 15) - 6;
          return { ...ch, viewerCount: Math.max(420, ch.viewerCount + delta) };
        })
      );
    }, 5000);
    return () => window.clearInterval(t);
  }, [isPlaying, activeChannel.id]);

  const showToast = (title: string, body: string) => {
    setToastMessage({ title, body });
    window.setTimeout(() => {
      setToastMessage((curr) => (curr?.title === title ? null : curr));
    }, 4500);
  };

  const pushSmartNotification = (
    title: string,
    body: string,
    category: ChannelNotification['category']
  ) => {
    const item: ChannelNotification = {
      id: `notif-${Date.now()}`,
      title,
      body,
      category,
      createdAt: 'الآن',
      read: false,
      deliveredCount: viewerCount,
      openRate: 76,
    };
    setNotifications((prev) => [item, ...prev]);
    showToast(title, body);

    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'granted'
    ) {
      try {
        new Notification(title, { body });
      } catch {
        // Ignore if blocked in iframe
      }
    }
  };

  const hasBroadcasterAccount = Boolean(authUser && broadcasterProfile);

  const syncChannelIfOwned = (channel: BroadcastChannel, isCreate = false) => {
    if (!authUser || !broadcasterProfile) return;
    if (channel.ownerId !== authUser.uid) return;
    void upsertPublishedChannel(channel, authUser, broadcasterProfile, { isCreate }).catch(
      () => {
        // Sync errors are surfaced via handleFirestoreError logs without interrupting live playback
      }
    );
  };

  const handleCreateChannel = (params: {
    name: string;
    kind: ChannelKind;
    frequencyOrHandle: string;
    category: string;
    accentColor: string;
    isPublished?: boolean;
  }) => {
    if (!authUser || !broadcasterProfile) {
      setPendingOpenChannelAfterAccount(true);
      setIsAccountModalOpen(true);
      return;
    }

    const baseCreated = createDefaultChannel(params);
    const created: BroadcastChannel = {
      ...baseCreated,
      ownerId: authUser.uid,
      ownerName: broadcasterProfile.displayName,
      isPublished: params.isPublished ?? true,
    };

    setChannels((prev) => [...prev, created]);
    setActiveChannelId(created.id);
    setActiveTab('broadcast');
    syncChannelIfOwned(created, true);

    showToast(
      params.kind === 'radio' ? 'تم إطلاق إذاعة جديدة' : 'تم إنشاء قناة بث رقمي جديدة',
      `تم تشغيل «${created.name}» (${created.frequencyOrHandle}) ونشرها بنجاح.`
    );
  };

  const handleUpdateChannel = (
    channelId: string,
    updates: {
      name: string;
      frequencyOrHandle: string;
      category?: string;
      accentColor?: string;
    }
  ) => {
    const target = channels.find((c) => c.id === channelId);
    if (!target) return;

    const nextAccent = updates.accentColor || target.identities.broadcast.accentColor;
    const nextChannel: BroadcastChannel = {
      ...target,
      name: updates.name,
      frequencyOrHandle: updates.frequencyOrHandle,
      category: updates.category ?? target.category,
      logoConfig: {
        ...target.logoConfig,
        channelShortName: updates.name,
      },
      identities: {
        ...target.identities,
        broadcast: { ...target.identities.broadcast, accentColor: nextAccent },
      },
    };

    setChannels((prev) =>
      prev.map((ch) => (ch.id === channelId ? nextChannel : ch))
    );
    syncChannelIfOwned(nextChannel);
    showToast('تم تحديث الاسم', `تم تعديل الاسم إلى «${updates.name}» بنجاح.`);
  };

  const handleDeleteChannel = (channelId: string) => {
    if (channels.length <= 1) return;
    const target = channels.find((c) => c.id === channelId);
    setChannels((prev) => {
      const next = prev.filter((c) => c.id !== channelId);
      if (activeChannelId === channelId && next[0]) {
        setActiveChannelId(next[0].id);
      }
      return next;
    });
    if (target && authUser && target.ownerId === authUser.uid) {
      void deletePublishedChannel(target.id).catch(() => {
        // Logged via handleFirestoreError
      });
    }
  };

  const handleWatchDirectoryChannel = (entry: LiveDirectoryEntry) => {
    const existingLocal = channels.find((c) => c.id === entry.id);
    if (existingLocal) {
      setChannels((prev) =>
        prev.map((ch) => (ch.id === entry.id ? { ...ch, isPlaying: true } : ch))
      );
      setActiveChannelId(entry.id);
    } else if (entry.remoteRecord) {
      const converted = channelRecordToBroadcastChannel(entry.remoteRecord);
      setChannels((prev) => [...prev, converted]);
      setActiveChannelId(converted.id);
    }
    setIsRenamingChannel(false);
    setActiveTab('broadcast');
    showToast(
      entry.kind === 'radio' ? 'تم تشغيل الإذاعة المباشرة' : 'تم فتح البث المباشر',
      `تشاهد الآن: ${entry.name}`
    );
  };

  const handleNextVideo = () => {
    setCurrentVideoIndex((prev) => (prev + 1) % Math.max(1, videos.length));
  };

  const handlePrevVideo = () => {
    setCurrentVideoIndex((prev) =>
      prev - 1 < 0 ? Math.max(0, videos.length - 1) : prev - 1
    );
  };

  const handleAddVideo = (video: VideoItem) => {
    const nextChannel: BroadcastChannel = {
      ...activeChannel,
      videos: [video, ...activeChannel.videos],
      currentVideoIndex: 0,
    };
    setVideos((prev) => [video, ...prev]);
    setCurrentVideoIndex(0);
    syncChannelIfOwned(nextChannel);
    showToast('تمت إضافة المحتوى', `أُدرج «${video.title}» في قائمة ${activeChannel.name}.`);
  };

  const handleDeleteVideo = (id: string) => {
    if (videos.length <= 1) return;
    setVideos((prev) => {
      const next = prev.filter((v) => v.id !== id);
      if (currentVideoIndex >= next.length) {
        setCurrentVideoIndex(0);
      }
      return next;
    });
  };

  const handleMoveVideo = (index: number, direction: 'up' | 'down') => {
    setVideos((prev) => {
      const targetIdx = direction === 'up' ? index - 1 : index + 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIdx];
      copy[targetIdx] = temp;
      return copy;
    });
  };

  const handleBroadcastVideoById = (videoId: string) => {
    const idx = videos.findIndex((v) => v.id === videoId);
    if (idx !== -1) {
      setCurrentVideoIndex(idx);
      setIsPlaying(true);
      setActiveTab('broadcast');
      showToast('تم التحويل على الهواء', `يعرض الآن: ${videos[idx].title}`);
    }
  };

  const handleSyncLiveToSchedule = () => {
    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();
    const matched = schedule.find((slot) => {
      const [h, m] = slot.startTime.split(':').map(Number);
      const start = (h || 0) * 60 + (m || 0);
      return nowMins >= start && nowMins < start + slot.durationMin;
    });

    if (matched) {
      handleBroadcastVideoById(matched.videoId);
    } else if (schedule[0]) {
      handleBroadcastVideoById(schedule[0].videoId);
    }
  };

  const handleChangeQuality = (nextQuality: QualityOption) => {
    setQuality(nextQuality);
    const qualityRule = notificationRules.find((r) => r.id === 'rule-quality');
    if (qualityRule?.enabled) {
      showToast(
        'تم تحديث جودة البث',
        `يعمل البث الآن بدقة ${nextQuality === 'auto' ? 'تلقائي (Auto)' : nextQuality}`
      );
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const currentVideo = videos[currentVideoIndex] ?? videos[0];

  const navItems: { id: WorkspaceTab; label: string }[] = [
    { id: 'broadcast', label: 'البث المباشر' },
    { id: 'directory', label: 'القنوات والإذاعات المباشرة' },
    { id: 'studio', label: 'استوديو التحكم' },
    { id: 'schedule', label: 'الجدول الزمني' },
    { id: 'analytics', label: 'التحليلات' },
    { id: 'identity', label: 'الهوية البصرية' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('broadcast')}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            مدار البث الحر
          </button>

          {/* Zone 2: 5 Clean Single-Line Navigation Links */}
          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium"
            aria-label="التنقل الرئيسي"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-amber-600 dark:border-amber-400 text-slate-900 dark:text-white font-semibold'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('studio')}
              className="px-4 py-2 text-xs sm:text-sm font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              إضافة فيديو
            </button>
          </div>
        </div>

        {/* Mobile Nav Strip */}
        <div className="md:hidden border-t border-slate-200 dark:border-slate-800 px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`py-1 whitespace-nowrap shrink-0 ${
                activeTab === item.id
                  ? 'text-amber-600 dark:text-amber-400 font-bold'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      {/* Workspace Utility Bar */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-4">
          <RegionalClocks config={clockConfig} compact />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setPendingOpenChannelAfterAccount(false);
                setIsAccountModalOpen(true);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                hasBroadcasterAccount
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25'
                  : 'border-amber-500 bg-amber-600 text-white hover:bg-amber-700'
              }`}
            >
              {hasBroadcasterAccount ? (
                <>
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>حسابي: {broadcasterProfile?.displayName}</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>إنشاء حساب</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsChannelModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-amber-600/15 hover:bg-amber-600/25 text-amber-700 dark:text-amber-300 border border-amber-500/50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>إنشاء قناة البث الرقمي والإذاعة</span>
            </button>

            <button
              type="button"
              onClick={() => setIsLogoModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <ImagePlus className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>إضافة شعار</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setTickerConfig((prev) => ({
                  ...prev,
                  breakingEnabled: !prev.breakingEnabled,
                }))
              }
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                tickerConfig.breakingEnabled
                  ? 'border-red-600/60 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300'
                  : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>الشريط الأحمر</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setTickerConfig((prev) => ({ ...prev, enabled: !prev.enabled }))
              }
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                tickerConfig.enabled
                  ? 'border-blue-600/60 bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300'
                  : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              <Newspaper className="w-3.5 h-3.5" />
              <span>الشريط الأزرق</span>
            </button>

            <button
              type="button"
              onClick={() => setIsNotificationsOpen(true)}
              className="relative flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>الإشعارات</span>
              {unreadCount > 0 && (
                <span className="font-mono-tabular text-[11px] font-bold text-amber-600 dark:text-amber-400">
                  ({unreadCount})
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsShareOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>مشاركة</span>
            </button>

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
              aria-label={isDark ? 'التبديل إلى الوضع النهاري' : 'التبديل إلى الوضع المظلم'}
            >
              {isDark ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span>الوضع النهاري</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-700" />
                  <span>الوضع المظلم</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Multi-Channel Switcher Bar */}
        <div className="border-t border-slate-200/70 dark:border-slate-800/80 bg-slate-100/70 dark:bg-slate-950/60">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0 pl-1">
              القنوات ({channels.length}):
            </span>

            {channels.map((ch) => {
              const isSelected = ch.id === activeChannel.id;
              const isRadio = ch.kind === 'radio';
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    setActiveChannelId(ch.id);
                    setIsRenamingChannel(false);
                  }}
                  style={
                    isSelected
                      ? {
                          borderColor: ch.identities.broadcast.accentColor,
                          backgroundColor: `${ch.identities.broadcast.accentColor}1f`,
                        }
                      : undefined
                  }
                  className={`flex items-center gap-2 px-3 py-1 text-xs font-semibold border rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    isSelected
                      ? 'text-slate-900 dark:text-white'
                      : 'border-slate-300 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {isRadio ? (
                    <Radio className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  ) : (
                    <Tv className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  )}
                  <span>{ch.name}</span>
                  <span className="font-mono-tabular text-[10px] opacity-70" dir="ltr">
                    {ch.frequencyOrHandle}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                if (isRenamingChannel) {
                  setIsRenamingChannel(false);
                } else {
                  setRenameChannelName(activeChannel.name);
                  setRenameChannelFreq(activeChannel.frequencyOrHandle);
                  setIsRenamingChannel(true);
                }
              }}
              className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold border rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                isRenamingChannel
                  ? 'bg-sky-600 text-white border-sky-500'
                  : 'border-slate-300 dark:border-slate-700 bg-white/70 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800'
              }`}
            >
              <Pencil className="w-3 h-3 shrink-0" />
              <span>
                {activeChannel.kind === 'radio'
                  ? 'تعديل اسم الإذاعة'
                  : 'تعديل اسم القناة'}
              </span>
            </button>
          </div>

          {isRenamingChannel && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!renameChannelName.trim()) return;
                handleUpdateChannel(activeChannel.id, {
                  name: renameChannelName.trim(),
                  frequencyOrHandle:
                    renameChannelFreq.trim() || activeChannel.frequencyOrHandle,
                });
                setIsRenamingChannel(false);
              }}
              className="max-w-[1440px] mx-auto px-4 sm:px-6 pb-2.5 flex flex-wrap items-center gap-2 border-t border-slate-200/60 dark:border-slate-800/70 pt-2"
            >
              <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                {activeChannel.kind === 'radio' ? 'تعديل الإذاعة:' : 'تعديل القناة:'}
              </span>
              <input
                type="text"
                value={renameChannelName}
                onChange={(e) => setRenameChannelName(e.target.value)}
                placeholder={
                  activeChannel.kind === 'radio' ? 'اسم الإذاعة الجديد...' : 'اسم القناة الجديد...'
                }
                className="flex-1 min-w-[170px] px-3 py-1.5 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:border-sky-500"
                autoFocus
              />
              <input
                type="text"
                dir="ltr"
                value={renameChannelFreq}
                onChange={(e) => setRenameChannelFreq(e.target.value)}
                placeholder={
                  activeChannel.kind === 'radio' ? '94.5 FM · DAB+' : 'CH-101 · 1080p HD'
                }
                className="w-44 px-3 py-1.5 text-xs font-mono-tabular bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-lg focus:outline-none focus:border-sky-500"
              />
              <button
                type="submit"
                className="flex items-center gap-1 px-3.5 py-1.5 text-xs font-bold bg-sky-600 text-white rounded-lg hover:bg-sky-500 whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                <span>حفظ</span>
              </button>
              <button
                type="button"
                onClick={() => setIsRenamingChannel(false)}
                className="px-3 py-1.5 text-xs font-semibold border border-slate-300 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                إلغاء
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Active Workspace Viewport */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'broadcast' && (
          <BroadcastPlayer
            videos={videos}
            currentVideoIndex={currentVideoIndex}
            isPlaying={isPlaying}
            autoAdvance={autoAdvance}
            quality={quality}
            logoConfig={logoConfig}
            screenBadge={screenBadge}
            screenText={screenText}
            tickerConfig={tickerConfig}
            clockConfig={clockConfig}
            identity={identities.broadcast}
            viewerCount={viewerCount}
            channelName={activeChannel.name}
            channelKind={activeChannel.kind}
            channelFrequency={activeChannel.frequencyOrHandle}
            radioGrayBackground={
              activeChannel.radioGrayBackground ?? activeChannel.kind === 'radio'
            }
            radioCenterLogo={
              activeChannel.radioCenterLogo ?? activeChannel.kind === 'radio'
            }
            onToggleRadioGrayBackground={() =>
              updateActiveChannel((ch) => ({
                ...ch,
                radioGrayBackground: !(ch.radioGrayBackground ?? ch.kind === 'radio'),
              }))
            }
            onToggleRadioCenterLogo={() =>
              updateActiveChannel((ch) => ({
                ...ch,
                radioCenterLogo: !(ch.radioCenterLogo ?? ch.kind === 'radio'),
              }))
            }
            onEnableRadioLogoShowcase={() =>
              updateActiveChannel((ch) => ({
                ...ch,
                radioGrayBackground: true,
                radioCenterLogo: true,
                logoConfig: { ...ch.logoConfig, enabled: true },
              }))
            }
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onNextVideo={handleNextVideo}
            onPrevVideo={handlePrevVideo}
            onSelectVideo={(idx) => {
              setCurrentVideoIndex(idx);
              setIsPlaying(true);
            }}
            onAddVideo={handleAddVideo}
            onChangeQuality={handleChangeQuality}
            onToggleAutoAdvance={() => setAutoAdvance((a) => !a)}
            onOpenLogoModal={() => setIsLogoModalOpen(true)}
            onUpdateLogo={setLogoConfig}
            onToggleTicker={() =>
              setTickerConfig((prev) => ({ ...prev, enabled: !prev.enabled }))
            }
            onToggleBreakingTicker={() =>
              setTickerConfig((prev) => ({
                ...prev,
                breakingEnabled: !prev.breakingEnabled,
              }))
            }
            onChangeTickerScale={(scale) =>
              setTickerConfig((prev) => ({ ...prev, tickerScale: scale }))
            }
            onChangeTickerStyle={(tickerStyle) =>
              setTickerConfig((prev) => ({ ...prev, tickerStyle }))
            }
            onToggleLiquidGlass={() =>
              setTickerConfig((prev) => ({ ...prev, liquidGlass: !prev.liquidGlass }))
            }
            onUpdateTicker={setTickerConfig}
            onUpdateScreenBadge={setScreenBadge}
            onToggleScreenClock={() =>
              setClockConfig((prev) => ({
                ...prev,
                showOnBroadcastScreen: !prev.showOnBroadcastScreen,
              }))
            }
            onChangeClockLayout={(tickerLayout) =>
              setClockConfig((prev) => ({
                ...prev,
                tickerLayout,
              }))
            }
            onOpenShareModal={() => setIsShareOpen(true)}
            onSendSmartReminder={() =>
              pushSmartNotification(
                `يعرض الآن على ${activeChannel.name}: ${currentVideo?.title}`,
                'انضم إلى البث المجاني المباشر عبر منصة مدار البث الحر.',
                'تذكير برنامج'
              )
            }
          />
        )}

        {activeTab === 'directory' && (
          <LiveDirectoryView
            localChannels={channels}
            publishedChannels={publishedChannels}
            activeChannelId={activeChannel.id}
            currentUserId={authUser?.uid}
            hasBroadcasterAccount={hasBroadcasterAccount}
            onWatchChannel={handleWatchDirectoryChannel}
            onOpenCreateAccount={() => {
              setPendingOpenChannelAfterAccount(false);
              setIsAccountModalOpen(true);
            }}
            onOpenCreateChannel={() => setIsChannelModalOpen(true)}
          />
        )}

        {activeTab === 'studio' && (
          <StudioControlPanel
            videos={videos}
            currentVideoIndex={currentVideoIndex}
            autoAdvance={autoAdvance}
            logoConfig={logoConfig}
            screenBadge={screenBadge}
            tickerConfig={tickerConfig}
            clockConfig={clockConfig}
            identity={identities.studio}
            onAddVideo={handleAddVideo}
            onDeleteVideo={handleDeleteVideo}
            onMoveVideo={handleMoveVideo}
            onPlayVideoNow={(idx) => {
              setCurrentVideoIndex(idx);
              setIsPlaying(true);
              setActiveTab('broadcast');
            }}
            onToggleAutoAdvance={() => setAutoAdvance((a) => !a)}
            onUpdateLogo={setLogoConfig}
            onUpdateScreenBadge={setScreenBadge}
            onUpdateTicker={setTickerConfig}
            onUpdateClock={setClockConfig}
          />
        )}

        {activeTab === 'schedule' && (
          <ScheduleManager
            schedule={schedule}
            videos={videos}
            identity={identities.schedule}
            onAddSlot={(slot) => {
              setSchedule((prev) => [...prev, slot]);
              showToast('تمت جدولة الفقرة', `سيبدأ البث الساعة ${slot.startTime}`);
            }}
            onDeleteSlot={(id) =>
              setSchedule((prev) => prev.filter((s) => s.id !== id))
            }
            onBroadcastSlotNow={handleBroadcastVideoById}
            onSyncLiveToSchedule={handleSyncLiveToSchedule}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsDashboard
            videos={videos}
            viewerCount={viewerCount}
            shareCount={shareCount}
            notificationsSentCount={notifications.length}
            identity={identities.analytics}
          />
        )}

        {activeTab === 'identity' && (
          <IdentityCustomizerView
            identities={identities}
            screenText={screenText}
            onUpdateScreenText={setScreenText}
            onUpdateInterfaceIdentity={(id, next) =>
              setIdentities((prev) => ({ ...prev, [id]: next }))
            }
            onApplyToAll={(template) => {
              setIdentities((prev) => ({
                broadcast: { ...prev.broadcast, ...template },
                studio: { ...prev.studio, ...template },
                schedule: { ...prev.schedule, ...template },
                analytics: { ...prev.analytics, ...template },
              }));
              showToast(
                'تم تعميم الهوية البصرية',
                'طُبّقت الألوان والخطوط المختارة على جميع واجهات القناة.'
              );
            }}
            onResetAll={() => {
              setIdentities(DEFAULT_IDENTITIES);
              setScreenText(INITIAL_SCREEN_TEXT);
              showToast(
                'تمت استعادة الهوية الافتراضية',
                'عادت جميع الواجهات إلى إعداداتها القياسية.'
              );
            }}
          />
        )}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 py-4 px-4 sm:px-6">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>مدار البث الحر — منصة مجانية ومفتوحة بدون حقوق لإنشاء القنوات الفضائية والإذاعية</span>
          <span>بث رقمي وإذاعي متعدد القنوات · محتوى CC0 والملكية العامة</span>
        </div>
      </footer>

      {/* Smart Toast Notification Banner */}
      {toastMessage && (
        <div className="fixed bottom-5 left-5 z-50 max-w-sm bg-slate-900 dark:bg-slate-800 text-white border border-slate-700 rounded-xl shadow-xl p-4 flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-amber-400">{toastMessage.title}</div>
            <p className="text-xs text-slate-200 mt-0.5">{toastMessage.body}</p>
          </div>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white p-0.5"
            aria-label="إغلاق الإشعار"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Modals & Drawers */}
      <NotificationsDrawer
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
        notifications={notifications}
        rules={notificationRules}
        onToggleRule={(id) =>
          setNotificationRules((prev) =>
            prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
          )
        }
        onMarkAllRead={() =>
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
        }
        onSendNotification={pushSmartNotification}
      />

      <SocialShareModal
        isOpen={isShareOpen}
        onClose={() => setIsShareOpen(false)}
        channelName={activeChannel.name || logoConfig.channelShortName || 'مدار البث الحر'}
        currentProgramTitle={currentVideo?.title ?? 'البث المباشر'}
        onShareRecorded={() => setShareCount((c) => c + 1)}
      />

      <LogoQuickModal
        isOpen={isLogoModalOpen}
        onClose={() => setIsLogoModalOpen(false)}
        logoConfig={logoConfig}
        screenBadge={screenBadge}
        isRadioChannel={activeChannel.kind === 'radio'}
        radioGrayBackground={
          activeChannel.radioGrayBackground ?? activeChannel.kind === 'radio'
        }
        radioCenterLogo={
          activeChannel.radioCenterLogo ?? activeChannel.kind === 'radio'
        }
        onToggleRadioGrayBackground={() =>
          updateActiveChannel((ch) => ({
            ...ch,
            radioGrayBackground: !(ch.radioGrayBackground ?? ch.kind === 'radio'),
          }))
        }
        onToggleRadioCenterLogo={() =>
          updateActiveChannel((ch) => ({
            ...ch,
            radioCenterLogo: !(ch.radioCenterLogo ?? ch.kind === 'radio'),
          }))
        }
        onUpdateLogo={setLogoConfig}
        onUpdateScreenBadge={setScreenBadge}
      />

      <ChannelManagerModal
        isOpen={isChannelModalOpen}
        channels={channels}
        activeChannelId={activeChannel.id}
        hasAccount={hasBroadcasterAccount}
        broadcasterName={broadcasterProfile?.displayName}
        onOpenAccountModal={() => {
          setPendingOpenChannelAfterAccount(true);
          setIsAccountModalOpen(true);
        }}
        onClose={() => setIsChannelModalOpen(false)}
        onSelectChannel={(id) => setActiveChannelId(id)}
        onCreateChannel={handleCreateChannel}
        onUpdateChannel={handleUpdateChannel}
        onDeleteChannel={handleDeleteChannel}
      />

      <AccountModal
        isOpen={isAccountModalOpen}
        user={authUser}
        profile={broadcasterProfile}
        myChannelsCount={
          authUser ? channels.filter((c) => c.ownerId === authUser.uid).length : 0
        }
        onClose={() => {
          setPendingOpenChannelAfterAccount(false);
          setIsAccountModalOpen(false);
        }}
        onProfileSaved={(savedProfile) => {
          setBroadcasterProfile(savedProfile);
          setIsAccountModalOpen(false);
          showToast(
            'تم تفعيل حساب المذيع',
            `مرحباً ${savedProfile.displayName}، يمكنك الآن إنشاء ونشر قنوات البث الرقمي والإذاعات.`
          );
          if (pendingOpenChannelAfterAccount) {
            setPendingOpenChannelAfterAccount(false);
            setIsChannelModalOpen(true);
          }
        }}
        onOpenCreateChannel={() => setIsChannelModalOpen(true)}
      />
    </div>
  );
}
