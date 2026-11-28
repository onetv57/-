import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  DEFAULT_IDENTITIES,
  INITIAL_CLOCK_CONFIG,
  INITIAL_LOGO,
  INITIAL_SCREEN_BADGE,
  INITIAL_SCREEN_TEXT,
  INITIAL_TICKER,
  createDefaultChannel,
} from '../data/initialChannelData';
import { OperationType, db, handleFirestoreError } from '../firebase';
import {
  BroadcastChannel,
  BroadcasterProfile,
  PublishedChannelRecord,
} from '../types/channel';

function clampText(value: string | undefined, maxLength: number, fallback = ''): string {
  const cleaned = (value ?? fallback).trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLength);
}

function sanitizeSafeUrl(
  value: string | undefined,
  maxLength: number,
  fallback?: string
): string | undefined {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
    return fallback;
  }
  return trimmed.slice(0, maxLength);
}

function normalizeValidId(id: string): string {
  const sanitized = id.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  return sanitized || `ch-${Date.now()}`;
}

function sanitizeHexColor(hex: string | undefined, fallback: string): string {
  if (hex && /^#[0-9a-fA-F]{6}$/.test(hex.trim())) {
    return hex.trim();
  }
  return fallback;
}

export async function fetchBroadcasterProfile(uid: string): Promise<BroadcasterProfile | null> {
  const safeUid = normalizeValidId(uid);
  const path = `users/${safeUid}/public/profile`;
  try {
    const snap = await getDoc(doc(db, 'users', safeUid, 'public', 'profile'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid || safeUid),
      displayName: String(data.displayName || 'مذيع'),
      studioName: String(data.studioName || 'استوديو البث'),
      bio: data.bio ? String(data.bio) : undefined,
      photoUrl: data.photoUrl ? String(data.photoUrl) : undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveBroadcasterAccount(
  user: User,
  input: {
    displayName: string;
    studioName: string;
    bio?: string;
  }
): Promise<BroadcasterProfile> {
  const safeUid = normalizeValidId(user.uid);
  const displayName = clampText(input.displayName, 80, user.displayName || 'مذيع جديد');
  const studioName = clampText(input.studioName, 100, `استوديو ${displayName}`);
  const bio = clampText(input.bio, 240);
  const photoUrl = sanitizeSafeUrl(user.photoURL || undefined, 500);

  const publicRef = doc(db, 'users', safeUid, 'public', 'profile');
  const privateRef = doc(db, 'users', safeUid, 'private', 'info');

  const publicPath = `users/${safeUid}/public/profile`;
  const privatePath = `users/${safeUid}/private/info`;

  let existingPublicCreatedAt: unknown = null;
  try {
    const existingSnap = await getDoc(publicRef);
    if (existingSnap.exists()) {
      existingPublicCreatedAt = existingSnap.data().createdAt;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, publicPath);
  }

  const publicPayload: Record<string, unknown> = {
    uid: safeUid,
    displayName: displayName.length >= 2 ? displayName : `${displayName} .`,
    studioName: studioName.length >= 2 ? studioName : `${studioName} .`,
    updatedAt: serverTimestamp(),
  };
  if (bio) publicPayload.bio = bio;
  if (photoUrl) publicPayload.photoUrl = photoUrl;

  try {
    if (existingPublicCreatedAt) {
      await updateDoc(publicRef, publicPayload);
    } else {
      await setDoc(publicRef, {
        ...publicPayload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existingPublicCreatedAt ? OperationType.UPDATE : OperationType.CREATE,
      publicPath
    );
  }

  const email = clampText(user.email || '', 160);
  if (email.length >= 3) {
    let existingPrivateCreatedAt: unknown = null;
    try {
      const privSnap = await getDoc(privateRef);
      if (privSnap.exists()) {
        existingPrivateCreatedAt = privSnap.data().createdAt;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, privatePath);
    }

    try {
      if (existingPrivateCreatedAt) {
        await updateDoc(privateRef, {
          email,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(privateRef, {
          uid: safeUid,
          email,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(
        error,
        existingPrivateCreatedAt ? OperationType.UPDATE : OperationType.CREATE,
        privatePath
      );
    }
  }

  return {
    uid: safeUid,
    displayName: String(publicPayload.displayName),
    studioName: String(publicPayload.studioName),
    bio: bio || undefined,
    photoUrl,
  };
}

export async function upsertPublishedChannel(
  channel: BroadcastChannel,
  user: User,
  profile: BroadcasterProfile,
  options?: { isCreate?: boolean }
): Promise<PublishedChannelRecord> {
  const safeId = normalizeValidId(channel.id);
  const safeOwnerId = normalizeValidId(user.uid);
  const path = `channels/${safeId}`;
  const docRef = doc(db, 'channels', safeId);

  const activeVideo = channel.videos[channel.currentVideoIndex] ?? channel.videos[0];
  const breakingItem = channel.tickerConfig.items.find((i) => i.active && i.label === 'عاجل');
  const newsItem = channel.tickerConfig.items.find((i) => i.active && i.label !== 'عاجل');

  const safeStreamSourceType =
    activeVideo?.sourceType === 'hls-m3u8' ||
    activeVideo?.sourceType === 'youtube-live' ||
    activeVideo?.sourceType === 'external-url'
      ? activeVideo.sourceType
      : 'studio-feed';

  const safeStreamUrl = sanitizeSafeUrl(activeVideo?.videoUrl, 1000);
  const safeThumbnailUrl = sanitizeSafeUrl(
    activeVideo?.thumbnailUrl,
    1000,
    '/src/assets/images/broadcast_news_studio_1795718243110.jpg'
  );
  const safeLogoUrl = sanitizeSafeUrl(
    channel.logoConfig.imageUrl,
    1000,
    '/src/assets/images/channel_orbit_emblem_1795718243735.jpg'
  );

  const safeViewerCount = Math.max(0, Math.min(10000000, Math.round(channel.viewerCount || 0)));
  const safeAccent = sanitizeHexColor(
    channel.identities.broadcast.accentColor,
    channel.kind === 'radio' ? '#0284c7' : '#d97706'
  );

  const basePayload: Record<string, unknown> = {
    name: clampText(channel.name, 100, 'قناة بث مباشر'),
    ownerName: clampText(profile.displayName, 80, 'مذيع'),
    frequencyOrHandle: clampText(
      channel.frequencyOrHandle,
      60,
      channel.kind === 'radio' ? '94.5 FM · DAB+' : 'CH-101 · HD'
    ),
    category: clampText(channel.category, 80, 'بث مباشر'),
    accentColor: safeAccent,
    isPublished: channel.isPublished ?? true,
    isPlaying: Boolean(channel.isPlaying),
    currentProgramTitle: clampText(activeVideo?.title, 160, 'البث المباشر'),
    streamSourceType: safeStreamSourceType,
    radioGrayBackground: Boolean(channel.radioGrayBackground ?? channel.kind === 'radio'),
    radioCenterLogo: Boolean(channel.radioCenterLogo ?? channel.kind === 'radio'),
    updatedAt: serverTimestamp(),
  };

  if (safeStreamUrl) basePayload.streamUrl = safeStreamUrl;
  if (safeThumbnailUrl) basePayload.thumbnailUrl = safeThumbnailUrl;
  if (safeLogoUrl) basePayload.logoUrl = safeLogoUrl;
  if (breakingItem?.text) basePayload.breakingTickerText = clampText(breakingItem.text, 240);
  if (newsItem?.text) basePayload.newsTickerText = clampText(newsItem.text, 240);

  const fullCreatePayload = {
    ...basePayload,
    id: safeId,
    ownerId: safeOwnerId,
    kind: channel.kind,
    viewerCount: safeViewerCount,
    createdAt: serverTimestamp(),
  };

  if (options?.isCreate) {
    try {
      await setDoc(docRef, fullCreatePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  } else {
    try {
      await updateDoc(docRef, basePayload);
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'not-found') {
        try {
          await setDoc(docRef, fullCreatePayload);
        } catch (createError) {
          handleFirestoreError(createError, OperationType.CREATE, path);
        }
      } else {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
  }

  return {
    id: safeId,
    ownerId: safeOwnerId,
    ownerName: String(basePayload.ownerName),
    name: String(basePayload.name),
    kind: channel.kind,
    frequencyOrHandle: String(basePayload.frequencyOrHandle),
    category: String(basePayload.category),
    accentColor: safeAccent,
    isPublished: Boolean(basePayload.isPublished),
    isPlaying: Boolean(basePayload.isPlaying),
    viewerCount: safeViewerCount,
    currentProgramTitle: basePayload.currentProgramTitle
      ? String(basePayload.currentProgramTitle)
      : undefined,
    streamSourceType: safeStreamSourceType,
    streamUrl: safeStreamUrl,
    thumbnailUrl: safeThumbnailUrl,
    logoUrl: safeLogoUrl,
    breakingTickerText: basePayload.breakingTickerText
      ? String(basePayload.breakingTickerText)
      : undefined,
    newsTickerText: basePayload.newsTickerText
      ? String(basePayload.newsTickerText)
      : undefined,
    radioGrayBackground: Boolean(basePayload.radioGrayBackground),
    radioCenterLogo: Boolean(basePayload.radioCenterLogo),
  };
}

export async function deletePublishedChannel(channelId: string): Promise<void> {
  const safeId = normalizeValidId(channelId);
  const path = `channels/${safeId}`;
  try {
    await deleteDoc(doc(db, 'channels', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeLiveChannels(
  onData: (channels: PublishedChannelRecord[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = 'channels';
  const q = query(
    collection(db, 'channels'),
    where('isPublished', '==', true),
    limit(50)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const records: PublishedChannelRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id || d.id),
          ownerId: String(data.ownerId || ''),
          ownerName: String(data.ownerName || 'مذيع'),
          name: String(data.name || 'قناة بث'),
          kind: data.kind === 'radio' ? 'radio' : 'digital-tv',
          frequencyOrHandle: String(data.frequencyOrHandle || ''),
          category: String(data.category || ''),
          accentColor: String(data.accentColor || '#d97706'),
          isPublished: Boolean(data.isPublished),
          isPlaying: Boolean(data.isPlaying),
          viewerCount: Number(data.viewerCount || 0),
          currentProgramTitle: data.currentProgramTitle
            ? String(data.currentProgramTitle)
            : undefined,
          streamSourceType: data.streamSourceType as PublishedChannelRecord['streamSourceType'],
          streamUrl: data.streamUrl ? String(data.streamUrl) : undefined,
          thumbnailUrl: data.thumbnailUrl ? String(data.thumbnailUrl) : undefined,
          logoUrl: data.logoUrl ? String(data.logoUrl) : undefined,
          breakingTickerText: data.breakingTickerText
            ? String(data.breakingTickerText)
            : undefined,
          newsTickerText: data.newsTickerText ? String(data.newsTickerText) : undefined,
          radioGrayBackground:
            typeof data.radioGrayBackground === 'boolean'
              ? data.radioGrayBackground
              : undefined,
          radioCenterLogo:
            typeof data.radioCenterLogo === 'boolean' ? data.radioCenterLogo : undefined,
        };
      });
      onData(records);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Error logged by handleFirestoreError
      }
    }
  );
}

export function subscribeMyChannels(
  uid: string,
  onData: (channels: PublishedChannelRecord[]) => void
): () => void {
  const safeUid = normalizeValidId(uid);
  const path = `channels?ownerId=${safeUid}`;
  const q = query(
    collection(db, 'channels'),
    where('ownerId', '==', safeUid),
    limit(30)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const records: PublishedChannelRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id || d.id),
          ownerId: String(data.ownerId || safeUid),
          ownerName: String(data.ownerName || 'مذيع'),
          name: String(data.name || 'قناة بث'),
          kind: data.kind === 'radio' ? 'radio' : 'digital-tv',
          frequencyOrHandle: String(data.frequencyOrHandle || ''),
          category: String(data.category || ''),
          accentColor: String(data.accentColor || '#d97706'),
          isPublished: Boolean(data.isPublished),
          isPlaying: Boolean(data.isPlaying),
          viewerCount: Number(data.viewerCount || 0),
          currentProgramTitle: data.currentProgramTitle
            ? String(data.currentProgramTitle)
            : undefined,
          streamSourceType: data.streamSourceType as PublishedChannelRecord['streamSourceType'],
          streamUrl: data.streamUrl ? String(data.streamUrl) : undefined,
          thumbnailUrl: data.thumbnailUrl ? String(data.thumbnailUrl) : undefined,
          logoUrl: data.logoUrl ? String(data.logoUrl) : undefined,
          breakingTickerText: data.breakingTickerText
            ? String(data.breakingTickerText)
            : undefined,
          newsTickerText: data.newsTickerText ? String(data.newsTickerText) : undefined,
          radioGrayBackground:
            typeof data.radioGrayBackground === 'boolean'
              ? data.radioGrayBackground
              : undefined,
          radioCenterLogo:
            typeof data.radioCenterLogo === 'boolean' ? data.radioCenterLogo : undefined,
        };
      });
      onData(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Error logged by handleFirestoreError
      }
    }
  );
}

export function channelRecordToBroadcastChannel(
  rec: PublishedChannelRecord
): BroadcastChannel {
  const base = createDefaultChannel({
    id: rec.id,
    name: rec.name,
    kind: rec.kind,
    frequencyOrHandle: rec.frequencyOrHandle,
    category: rec.category,
    accentColor: rec.accentColor,
  });

  const isLiveExternal =
    rec.streamSourceType === 'hls-m3u8' || rec.streamSourceType === 'youtube-live';

  const primaryVideo = {
    ...base.videos[0],
    title: rec.currentProgramTitle || base.videos[0].title,
    sourceType: rec.streamSourceType || base.videos[0].sourceType,
    videoUrl: rec.streamUrl,
    isLiveStream: isLiveExternal,
    thumbnailUrl: rec.thumbnailUrl || base.videos[0].thumbnailUrl,
  };

  const tickerItems = [...base.tickerConfig.items];
  if (rec.breakingTickerText) {
    tickerItems[0] = {
      id: `${rec.id}-breaking-live`,
      label: 'عاجل',
      text: rec.breakingTickerText,
      active: true,
    };
  }
  if (rec.newsTickerText) {
    tickerItems[1] = {
      id: `${rec.id}-news-live`,
      label: 'أخبار',
      text: rec.newsTickerText,
      active: true,
    };
  }

  return {
    ...base,
    ownerId: rec.ownerId,
    ownerName: rec.ownerName,
    isPublished: rec.isPublished,
    isPlaying: true,
    viewerCount: rec.viewerCount || base.viewerCount,
    videos: [primaryVideo, ...base.videos.slice(1)],
    logoConfig: {
      ...INITIAL_LOGO,
      ...base.logoConfig,
      imageUrl: rec.logoUrl || base.logoConfig.imageUrl,
      channelShortName: rec.name,
    },
    tickerConfig: {
      ...INITIAL_TICKER,
      ...base.tickerConfig,
      items: tickerItems,
    },
    screenBadge: { ...INITIAL_SCREEN_BADGE, text: 'مباشر' },
    screenText: { ...INITIAL_SCREEN_TEXT },
    clockConfig: { ...INITIAL_CLOCK_CONFIG },
    identities: {
      ...DEFAULT_IDENTITIES,
      broadcast: { ...DEFAULT_IDENTITIES.broadcast, accentColor: rec.accentColor },
    },
    radioGrayBackground: rec.radioGrayBackground ?? rec.kind === 'radio',
    radioCenterLogo: rec.radioCenterLogo ?? rec.kind === 'radio',
  };
}
