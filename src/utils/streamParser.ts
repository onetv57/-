import { VideoSourceType } from '../types/channel';

export interface ParsedStreamInfo {
  sourceType: VideoSourceType;
  normalizedUrl: string;
  youtubeVideoId?: string;
  youtubeChannelId?: string;
  youtubeEmbedUrl?: string;
  suggestedThumbnailUrl?: string;
  isLiveStream: boolean;
}

const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Extracts a YouTube video ID or channel ID from any standard YouTube link:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/live/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://www.youtube.com/shorts/VIDEO_ID
 * - https://www.youtube.com/channel/UC_CHANNEL_ID/live
 * - https://www.youtube.com/embed/live_stream?channel=UC_CHANNEL_ID
 */
export function extractYouTubeTarget(rawUrl: string): {
  videoId?: string;
  channelId?: string;
} | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (YOUTUBE_ID_REGEX.test(trimmed)) {
    return { videoId: trimmed };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }

  const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
  const isYouTubeHost =
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtu.be' ||
    host === 'youtube-nocookie.com';

  if (!isYouTubeHost) return null;

  if (host === 'youtu.be') {
    const id = parsed.pathname.split('/').filter(Boolean)[0];
    if (id && YOUTUBE_ID_REGEX.test(id)) {
      return { videoId: id };
    }
  }

  const vParam = parsed.searchParams.get('v');
  if (vParam && YOUTUBE_ID_REGEX.test(vParam)) {
    return { videoId: vParam };
  }

  const channelParam = parsed.searchParams.get('channel');
  if (channelParam && channelParam.startsWith('UC')) {
    return { channelId: channelParam };
  }

  const parts = parsed.pathname.split('/').filter(Boolean);
  if (parts.length >= 2) {
    const [prefix, candidate] = parts;
    if (
      (prefix === 'live' || prefix === 'embed' || prefix === 'shorts' || prefix === 'v') &&
      YOUTUBE_ID_REGEX.test(candidate)
    ) {
      return { videoId: candidate };
    }
    if (prefix === 'channel' && candidate.startsWith('UC')) {
      return { channelId: candidate };
    }
  }

  return null;
}

export function isM3u8Url(rawUrl: string): boolean {
  const trimmed = rawUrl.trim().toLowerCase();
  if (!trimmed) return false;
  return (
    /\.m3u8(\?|#|$)/i.test(trimmed) ||
    trimmed.includes('format=m3u8') ||
    trimmed.includes('/hls/')
  );
}

export function buildYouTubeEmbedUrl(
  target: { videoId?: string; channelId?: string },
  options: { autoplay?: boolean; muted?: boolean } = {}
): string {
  const params = new URLSearchParams({
    autoplay: options.autoplay ? '1' : '0',
    mute: options.muted ? '1' : '0',
    playsinline: '1',
    rel: '0',
    modestbranding: '1',
    enablejsapi: '1',
  });

  if (target.videoId) {
    return `https://www.youtube.com/embed/${target.videoId}?${params.toString()}`;
  }

  if (target.channelId) {
    params.set('channel', target.channelId);
    return `https://www.youtube.com/embed/live_stream?${params.toString()}`;
  }

  return '';
}

export function parseStreamUrl(
  rawUrl: string,
  preferredType?: 'auto' | 'hls-m3u8' | 'youtube-live' | 'external-url'
): ParsedStreamInfo | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const yt = extractYouTubeTarget(trimmed);
  if (yt || preferredType === 'youtube-live') {
    if (yt) {
      return {
        sourceType: 'youtube-live',
        normalizedUrl: trimmed.startsWith('http') ? trimmed : `https://${trimmed}`,
        youtubeVideoId: yt.videoId,
        youtubeChannelId: yt.channelId,
        youtubeEmbedUrl: buildYouTubeEmbedUrl(yt, { autoplay: true, muted: true }),
        suggestedThumbnailUrl: yt.videoId
          ? `https://i.ytimg.com/vi/${yt.videoId}/hqdefault.jpg`
          : undefined,
        isLiveStream: true,
      };
    }
  }

  if (isM3u8Url(trimmed) || preferredType === 'hls-m3u8') {
    return {
      sourceType: 'hls-m3u8',
      normalizedUrl: trimmed,
      isLiveStream: true,
    };
  }

  return {
    sourceType: 'external-url',
    normalizedUrl: trimmed,
    isLiveStream: false,
  };
}
