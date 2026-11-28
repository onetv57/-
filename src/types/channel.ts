export type InterfaceId = 'broadcast' | 'studio' | 'schedule' | 'analytics';

export type QualityOption = 'auto' | '1080p' | '720p' | '480p' | '360p';

export type VideoLicense = 'CC0 بدون حقوق' | 'ملكية عامة' | 'CC-BY مفتوح' | 'محتوى أصلي حر';

export type VideoSourceType =
  | 'studio-feed'
  | 'local-file'
  | 'external-url'
  | 'hls-m3u8'
  | 'youtube-live';

export interface VideoItem {
  id: string;
  title: string;
  category: 'أخبار' | 'وثائقي' | 'ثقافة' | 'علوم وتقنية' | 'بث مجتمعي';
  durationSec: number;
  license: VideoLicense;
  sourceType: VideoSourceType;
  videoUrl?: string;
  isLiveStream?: boolean;
  thumbnailUrl: string;
  description: string;
  qualitiesAvailable: Exclude<QualityOption, 'auto'>[];
  playsCount: number;
  completionRate: number;
  addedAt: string;
}

export interface ScheduleSlot {
  id: string;
  videoId: string;
  startTime: string; // HH:MM 24h
  durationMin: number;
  repeatRule: 'يومياً' | 'أيام العمل' | 'نهاية الأسبوع' | 'مرة واحدة';
  notifyBeforeMin: number;
  isFeatured?: boolean;
}

export interface TickerItem {
  id: string;
  text: string;
  label: 'عاجل' | 'أخبار' | 'ثقافة' | 'اقتصاد' | 'تقنية';
  active: boolean;
}

export type TickerStyle = 'capsule' | 'square';

export interface TickerConfig {
  enabled: boolean;
  breakingEnabled: boolean;
  breakingBadgeText: string;
  newsBadgeText: string;
  tickerScale: number; // percentage 30 to 145
  tickerStyle: TickerStyle;
  liquidGlass: boolean;
  useCustomColors?: boolean;
  breakingColor?: string;
  newsColor?: string;
  textColor?: string;
  speedSec: number;
  accentBg: string;
  barBg: string;
  showBreakingBadge: boolean;
  items: TickerItem[];
}

export type LogoPosition = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';

export type ScreenBadgePosition = 'beside-logo' | 'below-logo' | 'top-left' | 'bottom-right' | 'bottom-left';

export type LogoAspectRatio = 'auto' | '9:16' | '3:4' | '1:1' | '4:3' | '16:9';

export interface LogoConfig {
  enabled: boolean;
  imageUrl: string;
  channelShortName: string;
  position: LogoPosition;
  aspectRatio: LogoAspectRatio;
  opacity: number; // 0.3 to 1
  sizePx: number; // 36 to 120
  offsetX?: number; // -320 to 320 px
  offsetY?: number; // -220 to 220 px
}

export interface ScreenBadgeConfig {
  enabled: boolean;
  text: string;
  position: ScreenBadgePosition;
  showBox: boolean;
}

export type RegionalCityId = 'amman' | 'cairo' | 'jerusalem' | 'baghdad';

export type ClockTickerLayout = 'auto' | 'stacked' | 'inline';

export interface ClockConfig {
  enabled: boolean;
  cities: RegionalCityId[];
  format24h: boolean;
  showSeconds: boolean;
  showOnBroadcastScreen: boolean;
  tickerLayout: ClockTickerLayout;
}

export interface NotificationRule {
  id: string;
  title: string;
  description: string;
  enabled: boolean;
}

export interface ChannelNotification {
  id: string;
  title: string;
  body: string;
  category: 'تذكير برنامج' | 'خبر عاجل' | 'تنبيه جودة' | 'بث مباشر';
  createdAt: string;
  read: boolean;
  deliveredCount: number;
  openRate: number;
}

export type FontOption =
  | 'Cairo'
  | 'IBM Plex Sans Arabic'
  | 'Tajawal'
  | 'Amiri'
  | 'Almarai'
  | 'Changa'
  | 'Noto Kufi Arabic'
  | 'Readex Pro'
  | 'Rubik';

export interface ScreenTextConfig {
  fontFamily: FontOption;
  textScale: number; // 70 to 150 (%)
}

export type SurfaceTone = 'balanced' | 'studio-dark' | 'warm-paper' | 'cool-slate';
export type RadiusStyle = 'sharp' | 'balanced' | 'soft';

export interface InterfaceIdentity {
  interfaceTitle: string;
  accentColor: string;
  secondaryColor: string;
  fontFamily: FontOption;
  surfaceTone: SurfaceTone;
  radiusStyle: RadiusStyle;
  layoutVariant: string;
}

export type AllInterfaceIdentities = Record<InterfaceId, InterfaceIdentity>;

export type AnalyticsTimeframe = '1h' | '24h' | '7d' | '30d';

export interface AnalyticsPoint {
  label: string;
  viewers: number;
  engagement: number;
}

export interface RegionalMetric {
  city: string;
  sharePercent: number;
  viewers: number;
}

export type ChannelKind = 'digital-tv' | 'radio';

export interface BroadcastChannel {
  id: string;
  name: string;
  kind: ChannelKind;
  frequencyOrHandle: string;
  category: string;
  createdAt: string;
  videos: VideoItem[];
  schedule: ScheduleSlot[];
  tickerConfig: TickerConfig;
  logoConfig: LogoConfig;
  screenBadge: ScreenBadgeConfig;
  screenText: ScreenTextConfig;
  clockConfig: ClockConfig;
  identities: AllInterfaceIdentities;
  currentVideoIndex: number;
  isPlaying: boolean;
  autoAdvance: boolean;
  quality: QualityOption;
  viewerCount: number;
  radioGrayBackground?: boolean;
  radioCenterLogo?: boolean;
  ownerId?: string;
  ownerName?: string;
  isPublished?: boolean;
}

export interface BroadcasterProfile {
  uid: string;
  displayName: string;
  studioName: string;
  bio?: string;
  photoUrl?: string;
}

export interface PublishedChannelRecord {
  id: string;
  ownerId: string;
  ownerName: string;
  name: string;
  kind: ChannelKind;
  frequencyOrHandle: string;
  category: string;
  accentColor: string;
  isPublished: boolean;
  isPlaying: boolean;
  viewerCount: number;
  currentProgramTitle?: string;
  streamSourceType?: 'studio-feed' | 'external-url' | 'hls-m3u8' | 'youtube-live';
  streamUrl?: string;
  thumbnailUrl?: string;
  logoUrl?: string;
  breakingTickerText?: string;
  newsTickerText?: string;
  radioGrayBackground?: boolean;
  radioCenterLogo?: boolean;
}

