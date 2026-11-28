import {
  AllInterfaceIdentities,
  AnalyticsPoint,
  AnalyticsTimeframe,
  BroadcastChannel,
  ChannelKind,
  ChannelNotification,
  ClockConfig,
  LogoConfig,
  NotificationRule,
  RegionalCityId,
  RegionalMetric,
  ScheduleSlot,
  ScreenBadgeConfig,
  ScreenTextConfig,
  TickerConfig,
  VideoItem,
} from '../types/channel';

export const REGIONAL_CITIES: Record<
  RegionalCityId,
  { nameAr: string; timeZone: string; code: string }
> = {
  amman: { nameAr: 'عمّان', timeZone: 'Asia/Amman', code: 'AMM' },
  cairo: { nameAr: 'القاهرة', timeZone: 'Africa/Cairo', code: 'CAI' },
  jerusalem: { nameAr: 'القدس', timeZone: 'Asia/Jerusalem', code: 'JRS' },
  baghdad: { nameAr: 'بغداد', timeZone: 'Asia/Baghdad', code: 'BGW' },
};

export const INITIAL_VIDEOS: VideoItem[] = [
  {
    id: 'vid-news-1',
    title: 'النشرة الإخبارية المفتوحة — حصاد العواصم العربية',
    category: 'أخبار',
    durationSec: 420,
    license: 'CC0 بدون حقوق',
    sourceType: 'studio-feed',
    thumbnailUrl: '/src/assets/images/broadcast_news_studio_1795718243110.jpg',
    description:
      'تغطية إخبارية مجانية ومفتوحة المصدر تتابع أبرز المستجدات المحلية والإقليمية في عمّان والقاهرة والقدس وبغداد.',
    qualitiesAvailable: ['1080p', '720p', '480p', '360p'],
    playsCount: 18420,
    completionRate: 86,
    addedAt: '2026-11-26',
  },
  {
    id: 'vid-doc-2',
    title: 'تلال الزيتون والحجر — وثائقي التراث الجغرافي',
    category: 'وثائقي',
    durationSec: 640,
    license: 'ملكية عامة',
    sourceType: 'studio-feed',
    thumbnailUrl: '/src/assets/images/documentary_levant_landscape_1795718243030.jpg',
    description:
      'رحلة بصرية هادئة عبر القرى والمدرجات الجبلية الحجرية وبساتين الزيتون التاريخية بتصوير سينمائي مفتوح الحقوق.',
    qualitiesAvailable: ['1080p', '720p', '480p', '360p'],
    playsCount: 14210,
    completionRate: 91,
    addedAt: '2026-11-25',
  },
  {
    id: 'vid-culture-3',
    title: 'مكتبات ومقامات — ذاكرة العمارة العربية',
    category: 'ثقافة',
    durationSec: 510,
    license: 'CC-BY مفتوح',
    sourceType: 'studio-feed',
    thumbnailUrl: '/src/assets/images/culture_arab_heritage_1795718243811.jpg',
    description:
      'قراءة معمّقة في تطور الدور الثقافية والمكتبات الكلاسيكية وفنون الأقواس الحجرية في المشرق العربي.',
    qualitiesAvailable: ['1080p', '720p', '480p', '360p'],
    playsCount: 11890,
    completionRate: 84,
    addedAt: '2026-11-24',
  },
  {
    id: 'vid-tech-4',
    title: 'البث الفضائي المفتوح — دليل الإنتاج الإعلامي الحر',
    category: 'علوم وتقنية',
    durationSec: 360,
    license: 'محتوى أصلي حر',
    sourceType: 'studio-feed',
    thumbnailUrl: '/src/assets/images/broadcast_news_studio_1795718243110.jpg',
    description:
      'شرح عملي لآليات إطلاق القنوات الرقمية والفضائية المفتوحة باستخدام معايير البث التكيفي وتعدد الجودات.',
    qualitiesAvailable: ['1080p', '720p', '480p', '360p'],
    playsCount: 9540,
    completionRate: 79,
    addedAt: '2026-11-22',
  },
];

export const INITIAL_SCHEDULE: ScheduleSlot[] = [
  {
    id: 'slot-1',
    videoId: 'vid-news-1',
    startTime: '08:00',
    durationMin: 60,
    repeatRule: 'يومياً',
    notifyBeforeMin: 5,
    isFeatured: true,
  },
  {
    id: 'slot-2',
    videoId: 'vid-doc-2',
    startTime: '10:00',
    durationMin: 90,
    repeatRule: 'يومياً',
    notifyBeforeMin: 10,
  },
  {
    id: 'slot-3',
    videoId: 'vid-culture-3',
    startTime: '13:30',
    durationMin: 60,
    repeatRule: 'يومياً',
    notifyBeforeMin: 5,
  },
  {
    id: 'slot-4',
    videoId: 'vid-tech-4',
    startTime: '17:00',
    durationMin: 45,
    repeatRule: 'أيام العمل',
    notifyBeforeMin: 5,
  },
  {
    id: 'slot-5',
    videoId: 'vid-news-1',
    startTime: '20:00',
    durationMin: 60,
    repeatRule: 'يومياً',
    notifyBeforeMin: 10,
    isFeatured: true,
  },
];

export const INITIAL_TICKER: TickerConfig = {
  enabled: true,
  breakingEnabled: true,
  breakingBadgeText: 'عاجل',
  newsBadgeText: 'شريط الأخبار',
  tickerScale: 100,
  tickerStyle: 'capsule',
  liquidGlass: false,
  useCustomColors: false,
  breakingColor: '#b91c1c',
  newsColor: '#1d4ed8',
  textColor: '#ffffff',
  speedSec: 36,
  accentBg: '#b91c1c',
  barBg: '#0f172a',
  showBreakingBadge: true,
  items: [
    {
      id: 'tick-1',
      label: 'عاجل',
      text: 'انطلاق البث التجريبي المفتوح لقناة مدار البث الحر بتغطية مجانية وبدون حقوق ملكية للجميع',
      active: true,
    },
    {
      id: 'tick-5',
      label: 'عاجل',
      text: 'تغطية متواصلة على الهواء مباشرة من عمّان والقاهرة والقدس وبغداد بجودة فائقة الوضوح',
      active: true,
    },
    {
      id: 'tick-2',
      label: 'أخبار',
      text: 'توقيت البث الموحد يغطي الآن عمّان والقاهرة والقدس وبغداد بجودات متعددة تصل إلى 1080p',
      active: true,
    },
    {
      id: 'tick-3',
      label: 'ثقافة',
      text: 'الليلة الساعة 20:00: عرض خاص للوثائقي المفتوح حول العمارة الحجرية والمكتبات التاريخية',
      active: true,
    },
    {
      id: 'tick-4',
      label: 'تقنية',
      text: 'بإمكان صُنّاع المحتوى رفع موادهم الحرة وإدراجها فوراً في الجدول الزمني التلقائي للقناة',
      active: true,
    },
  ],
};

export const INITIAL_LOGO: LogoConfig = {
  enabled: true,
  imageUrl: '/src/assets/images/channel_orbit_emblem_1795718243735.jpg',
  channelShortName: 'مدار الفضائية',
  position: 'top-left',
  aspectRatio: 'auto',
  opacity: 0.92,
  sizePx: 64,
  offsetX: 0,
  offsetY: 0,
};

export const INITIAL_SCREEN_BADGE: ScreenBadgeConfig = {
  enabled: true,
  text: 'بث تجريبي',
  position: 'beside-logo',
  showBox: true,
};

export const INITIAL_SCREEN_TEXT: ScreenTextConfig = {
  fontFamily: 'Cairo',
  textScale: 100,
};

export const INITIAL_CLOCK_CONFIG: ClockConfig = {
  enabled: true,
  cities: ['amman', 'cairo', 'jerusalem', 'baghdad'],
  format24h: false,
  showSeconds: true,
  showOnBroadcastScreen: true,
  tickerLayout: 'auto',
};

export const INITIAL_NOTIFICATION_RULES: NotificationRule[] = [
  {
    id: 'rule-preshow',
    title: 'تنبيه قبل بدء البرامج المجدولة',
    description: 'إرسال إشعار ذكي للمشاهدين قبل انطلاق البرنامج التالي بـ 5 دقائق',
    enabled: true,
  },
  {
    id: 'rule-breaking',
    title: 'تنبيهات الأخبار العاجلة',
    description: 'إظهار إشعار فوري عند إضافة خبر عاجل جديد إلى الشريط الإخباري',
    enabled: true,
  },
  {
    id: 'rule-quality',
    title: 'تحسين الجودة التلقائي',
    description: 'إعلام المشاهد عند تبديل دقة البث تلقائياً للحفاظ على استمرارية التشغيل',
    enabled: true,
  },
  {
    id: 'rule-live',
    title: 'إشعار بدء البث المباشر',
    description: 'تنبيه المشتركين فور تشغيل البث التلقائي أو إدراج حلقة جديدة في القائمة',
    enabled: false,
  },
];

export const INITIAL_NOTIFICATIONS: ChannelNotification[] = [
  {
    id: 'notif-1',
    title: 'البث المباشر نشط الآن بجودة Full HD',
    body: 'بدأت فقرة النشرة الإخبارية المفتوحة — يمكنك التبديل بين الجودات من شريط المشغل.',
    category: 'بث مباشر',
    createdAt: 'قبل 4 دقائق',
    read: false,
    deliveredCount: 1240,
    openRate: 68,
  },
  {
    id: 'notif-2',
    title: 'تذكير برنامج قادم: تلال الزيتون والحجر',
    body: 'يبدأ العرض الوثائقي المفتوح في الموعد المحدد ضمن الجدول الزمني التلقائي.',
    category: 'تذكير برنامج',
    createdAt: 'قبل 22 دقيقة',
    read: false,
    deliveredCount: 980,
    openRate: 74,
  },
  {
    id: 'notif-3',
    title: 'تحديث الشريط الإخباري الإقليمي',
    body: 'تمت إضافة عاجل جديد وتزامن ساعات عمّان والقاهرة والقدس وبغداد على الهواء.',
    category: 'خبر عاجل',
    createdAt: 'قبل ساعة',
    read: true,
    deliveredCount: 1510,
    openRate: 81,
  },
];

export const DEFAULT_IDENTITIES: AllInterfaceIdentities = {
  broadcast: {
    interfaceTitle: 'شاشة البث المباشر الفضائي',
    accentColor: '#d97706',
    secondaryColor: '#0284c7',
    fontFamily: 'Cairo',
    surfaceTone: 'studio-dark',
    radiusStyle: 'balanced',
    layoutVariant: 'شاشة سينمائية متكاملة',
  },
  studio: {
    interfaceTitle: 'استوديو التحكم وإدارة المحتوى',
    accentColor: '#0f766e',
    secondaryColor: '#d97706',
    fontFamily: 'IBM Plex Sans Arabic',
    surfaceTone: 'balanced',
    radiusStyle: 'balanced',
    layoutVariant: 'تخطيط متوازن',
  },
  schedule: {
    interfaceTitle: 'الجدول الزمني والدليل البرامجي',
    accentColor: '#2563eb',
    secondaryColor: '#0f766e',
    fontFamily: 'Tajawal',
    surfaceTone: 'balanced',
    radiusStyle: 'sharp',
    layoutVariant: 'جدول زمني تفصيلي',
  },
  analytics: {
    interfaceTitle: 'تحليلات القناة وتفاعل الجمهور',
    accentColor: '#059669',
    secondaryColor: '#2563eb',
    fontFamily: 'IBM Plex Sans Arabic',
    surfaceTone: 'cool-slate',
    radiusStyle: 'balanced',
    layoutVariant: 'مؤشرات مفصلة',
  },
};

export const ANALYTICS_SERIES: Record<AnalyticsTimeframe, AnalyticsPoint[]> = {
  '1h': [
    { label: '10:00', viewers: 1120, engagement: 64 },
    { label: '10:10', viewers: 1245, engagement: 67 },
    { label: '10:20', viewers: 1310, engagement: 71 },
    { label: '10:30', viewers: 1490, engagement: 76 },
    { label: '10:40', viewers: 1420, engagement: 74 },
    { label: '10:50', viewers: 1630, engagement: 82 },
    { label: '11:00', viewers: 1785, engagement: 85 },
  ],
  '24h': [
    { label: '00:00', viewers: 640, engagement: 58 },
    { label: '04:00', viewers: 420, engagement: 52 },
    { label: '08:00', viewers: 1290, engagement: 72 },
    { label: '12:00', viewers: 1850, engagement: 79 },
    { label: '16:00', viewers: 1620, engagement: 75 },
    { label: '20:00', viewers: 2480, engagement: 88 },
    { label: '23:00', viewers: 1940, engagement: 83 },
  ],
  '7d': [
    { label: 'السبت', viewers: 14200, engagement: 74 },
    { label: 'الأحد', viewers: 15800, engagement: 77 },
    { label: 'الإثنين', viewers: 16900, engagement: 80 },
    { label: 'الثلاثاء', viewers: 16100, engagement: 78 },
    { label: 'الأربعاء', viewers: 18400, engagement: 83 },
    { label: 'الخميس', viewers: 21200, engagement: 87 },
    { label: 'الجمعة', viewers: 23900, engagement: 90 },
  ],
  '30d': [
    { label: 'الأسبوع 1', viewers: 68400, engagement: 73 },
    { label: 'الأسبوع 2', viewers: 74900, engagement: 76 },
    { label: 'الأسبوع 3', viewers: 86200, engagement: 81 },
    { label: 'الأسبوع 4', viewers: 98400, engagement: 86 },
  ],
};

export const ANALYTICS_REGIONAL: Record<AnalyticsTimeframe, RegionalMetric[]> = {
  '1h': [
    { city: 'عمّان', sharePercent: 28, viewers: 500 },
    { city: 'القاهرة', sharePercent: 31, viewers: 553 },
    { city: 'القدس', sharePercent: 19, viewers: 339 },
    { city: 'بغداد', sharePercent: 16, viewers: 286 },
    { city: 'مدن أخرى', sharePercent: 6, viewers: 107 },
  ],
  '24h': [
    { city: 'عمّان', sharePercent: 26, viewers: 3180 },
    { city: 'القاهرة', sharePercent: 33, viewers: 4035 },
    { city: 'القدس', sharePercent: 18, viewers: 2201 },
    { city: 'بغداد', sharePercent: 17, viewers: 2079 },
    { city: 'مدن أخرى', sharePercent: 6, viewers: 735 },
  ],
  '7d': [
    { city: 'عمّان', sharePercent: 27, viewers: 34150 },
    { city: 'القاهرة', sharePercent: 32, viewers: 40480 },
    { city: 'القدس', sharePercent: 19, viewers: 24035 },
    { city: 'بغداد', sharePercent: 16, viewers: 20240 },
    { city: 'مدن أخرى', sharePercent: 6, viewers: 7595 },
  ],
  '30d': [
    { city: 'عمّان', sharePercent: 26, viewers: 85250 },
    { city: 'القاهرة', sharePercent: 34, viewers: 111480 },
    { city: 'القدس', sharePercent: 18, viewers: 59020 },
    { city: 'بغداد', sharePercent: 16, viewers: 52460 },
    { city: 'مدن أخرى', sharePercent: 6, viewers: 19690 },
  ],
};

export function createDefaultChannel(params: {
  id?: string;
  name: string;
  kind: ChannelKind;
  frequencyOrHandle?: string;
  category?: string;
  accentColor?: string;
}): BroadcastChannel {
  const isRadio = params.kind === 'radio';
  const accent = params.accentColor || (isRadio ? '#0284c7' : '#d97706');
  const channelId = params.id || `ch-${Date.now()}`;

  const radioPrograms: VideoItem[] = [
    {
      id: `${channelId}-prog-1`,
      title: `${params.name} — الموجة الإخبارية الصباحية المباشرة`,
      category: 'أخبار',
      durationSec: 480,
      license: 'CC0 بدون حقوق',
      sourceType: 'studio-feed',
      thumbnailUrl: '/src/assets/images/broadcast_news_studio_1795718243110.jpg',
      description:
        'بث إذاعي رقمي مفتوح ينقل أبرز العناوين والتحليلات الصوتية الحرة على مدار الساعة.',
      qualitiesAvailable: ['1080p', '720p', '480p', '360p'],
      playsCount: 6420,
      completionRate: 88,
      addedAt: new Date().toISOString().slice(0, 10),
    },
    {
      id: `${channelId}-prog-2`,
      title: 'حوارات الثقافة والذاكرة العربية — بث صوتي حر',
      category: 'ثقافة',
      durationSec: 540,
      license: 'ملكية عامة',
      sourceType: 'studio-feed',
      thumbnailUrl: '/src/assets/images/culture_arab_heritage_1795718243811.jpg',
      description:
        'جلسات حوارية إذاعية مفتوحة المصدر تستعرض الأدب والتراث والموسيقى الهادئة.',
      qualitiesAvailable: ['1080p', '720p', '480p', '360p'],
      playsCount: 4180,
      completionRate: 92,
      addedAt: new Date().toISOString().slice(0, 10),
    },
  ];

  const baseVideos = isRadio
    ? radioPrograms
    : INITIAL_VIDEOS.map((v, i) => ({ ...v, id: `${channelId}-v-${i}` }));

  const customIdentities: AllInterfaceIdentities = {
    broadcast: { ...DEFAULT_IDENTITIES.broadcast, accentColor: accent },
    studio: { ...DEFAULT_IDENTITIES.studio, accentColor: accent },
    schedule: { ...DEFAULT_IDENTITIES.schedule, accentColor: accent },
    analytics: { ...DEFAULT_IDENTITIES.analytics, accentColor: accent },
  };

  return {
    id: channelId,
    name: params.name,
    kind: params.kind,
    frequencyOrHandle:
      params.frequencyOrHandle?.trim() || (isRadio ? '94.5 FM · DAB+' : 'CH-102 · Digital HD'),
    category: params.category?.trim() || (isRadio ? 'إذاعة إخبارية وحوارية' : 'بث تلفزيوني رقمي'),
    createdAt: new Date().toISOString().slice(0, 10),
    videos: baseVideos,
    schedule: INITIAL_SCHEDULE.slice(0, isRadio ? 2 : INITIAL_SCHEDULE.length).map((s, idx) => ({
      ...s,
      id: `${channelId}-slot-${idx}`,
      videoId: baseVideos[idx % baseVideos.length].id,
    })),
    tickerConfig: {
      ...INITIAL_TICKER,
      items: isRadio
        ? [
            {
              id: `${channelId}-t-1`,
              label: 'عاجل',
              text: `بث حي على موجات ${params.name} (${params.frequencyOrHandle || '94.5 FM'}) بدون حقوق ومجاني للجميع`,
              active: true,
            },
            {
              id: `${channelId}-t-2`,
              label: 'أخبار',
              text: `تستمعون الآن إلى ${params.name} — بث رقمي متواصل من عمّان والقاهرة والقدس وبغداد`,
              active: true,
            },
          ]
        : INITIAL_TICKER.items.map((item, idx) => ({
            ...item,
            id: `${channelId}-t-${idx}`,
          })),
    },
    logoConfig: {
      ...INITIAL_LOGO,
      channelShortName: params.name,
    },
    screenBadge: {
      ...INITIAL_SCREEN_BADGE,
      text: isRadio ? 'مباشر' : INITIAL_SCREEN_BADGE.text,
    },
    screenText: { ...INITIAL_SCREEN_TEXT },
    clockConfig: { ...INITIAL_CLOCK_CONFIG },
    identities: customIdentities,
    currentVideoIndex: 0,
    isPlaying: true,
    autoAdvance: true,
    quality: '1080p',
    viewerCount: isRadio ? 940 : 1785,
    radioGrayBackground: isRadio,
    radioCenterLogo: isRadio,
  };
}

export const INITIAL_CHANNELS: BroadcastChannel[] = [
  createDefaultChannel({
    id: 'ch-main-tv',
    name: 'قناة مدار البث الحر',
    kind: 'digital-tv',
    frequencyOrHandle: 'CH-101 · 1080p HD',
    category: 'فضائية إخبارية ووثائقية',
    accentColor: '#d97706',
  }),
  createDefaultChannel({
    id: 'ch-main-radio',
    name: 'إذاعة مدار الرقمية FM',
    kind: 'radio',
    frequencyOrHandle: '94.5 FM · DAB+',
    category: 'إذاعة إخبارية وحوارية',
    accentColor: '#0284c7',
  }),
];
