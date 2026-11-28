import { useEffect, useMemo, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  Bell,
  Check,
  Gamepad2,
  ImagePlus,
  Link2,
  Maximize2,
  Minimize2,
  Newspaper,
  Palette,
  Pause,
  Pencil,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  Settings2,
  Share2,
  SkipBack,
  SkipForward,
  Sparkles,
  Tv,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  ChannelKind,
  ClockConfig,
  ClockTickerLayout,
  InterfaceIdentity,
  LogoConfig,
  QualityOption,
  ScreenBadgeConfig,
  ScreenBadgePosition,
  ScreenTextConfig,
  TickerConfig,
  TickerStyle,
  VideoItem,
} from '../types/channel';
import {
  TICKER_COLOR_PRESETS,
  adjustHexBrightness,
  formatDuration,
  getButtonRadiusClass,
  getIdentityInlineStyle,
  getRadiusClass,
  hexToRgba,
} from '../utils/identityStyles';
import {
  buildYouTubeEmbedUrl,
  extractYouTubeTarget,
  isM3u8Url,
  parseStreamUrl,
} from '../utils/streamParser';
import { BlueRangeSlider } from './BlueRangeSlider';
import { LogoDpadControl } from './LogoDpadControl';
import { RegionalClocks } from './RegionalClocks';

interface BroadcastPlayerProps {
  videos: VideoItem[];
  currentVideoIndex: number;
  isPlaying: boolean;
  autoAdvance: boolean;
  quality: QualityOption;
  logoConfig: LogoConfig;
  screenBadge: ScreenBadgeConfig;
  screenText: ScreenTextConfig;
  tickerConfig: TickerConfig;
  clockConfig: ClockConfig;
  identity: InterfaceIdentity;
  viewerCount: number;
  channelName?: string;
  channelKind?: ChannelKind;
  channelFrequency?: string;
  radioGrayBackground?: boolean;
  radioCenterLogo?: boolean;
  onToggleRadioGrayBackground?: () => void;
  onToggleRadioCenterLogo?: () => void;
  onEnableRadioLogoShowcase?: () => void;
  onTogglePlay: () => void;
  onNextVideo: () => void;
  onPrevVideo: () => void;
  onSelectVideo: (index: number) => void;
  onAddVideo: (video: VideoItem) => void;
  onChangeQuality: (quality: QualityOption) => void;
  onToggleAutoAdvance: () => void;
  onOpenLogoModal: () => void;
  onUpdateLogo: (next: LogoConfig) => void;
  onToggleTicker: () => void;
  onToggleBreakingTicker: () => void;
  onChangeTickerScale: (scale: number) => void;
  onChangeTickerStyle: (style: TickerStyle) => void;
  onToggleLiquidGlass: () => void;
  onUpdateTicker: (next: TickerConfig) => void;
  onUpdateScreenBadge: (next: ScreenBadgeConfig) => void;
  onToggleScreenClock: () => void;
  onChangeClockLayout: (layout: ClockTickerLayout) => void;
  onOpenShareModal: () => void;
  onSendSmartReminder: () => void;
}

const QUALITY_OPTIONS: { value: QualityOption; label: string; bitrate: string }[] = [
  { value: 'auto', label: 'تلقائي (Auto)', bitrate: 'متكيف' },
  { value: '1080p', label: '1080p Full HD', bitrate: '6.5 Mbps' },
  { value: '720p', label: '720p HD', bitrate: '3.2 Mbps' },
  { value: '480p', label: '480p SD', bitrate: '1.4 Mbps' },
  { value: '360p', label: '360p توفير البيانات', bitrate: '700 Kbps' },
];

export function BroadcastPlayer({
  videos,
  currentVideoIndex,
  isPlaying,
  autoAdvance,
  quality,
  logoConfig,
  screenBadge,
  screenText,
  tickerConfig,
  clockConfig,
  identity,
  viewerCount,
  channelName,
  channelKind = 'digital-tv',
  channelFrequency,
  radioGrayBackground = false,
  radioCenterLogo = false,
  onToggleRadioGrayBackground,
  onToggleRadioCenterLogo,
  onEnableRadioLogoShowcase,
  onTogglePlay,
  onNextVideo,
  onPrevVideo,
  onSelectVideo,
  onAddVideo,
  onChangeQuality,
  onToggleAutoAdvance,
  onOpenLogoModal,
  onUpdateLogo,
  onToggleTicker,
  onToggleBreakingTicker,
  onChangeTickerScale,
  onChangeTickerStyle,
  onToggleLiquidGlass,
  onUpdateTicker,
  onUpdateScreenBadge,
  onToggleScreenClock,
  onChangeClockLayout,
  onOpenShareModal,
  onSendSmartReminder,
}: BroadcastPlayerProps) {
  const currentVideo = videos[currentVideoIndex] ?? videos[0];
  const nextVideo =
    videos.length > 1 ? videos[(currentVideoIndex + 1) % videos.length] : undefined;

  const [elapsedSec, setElapsedSec] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(80);
  const [audioNeedsGesture, setAudioNeedsGesture] = useState(false);
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const [showLogoDpad, setShowLogoDpad] = useState(false);
  const [showTextEditor, setShowTextEditor] = useState(false);
  const [showStreamDrawer, setShowStreamDrawer] = useState(false);
  const [showTickerColorDrawer, setShowTickerColorDrawer] = useState(false);
  const [quickStreamMode, setQuickStreamMode] = useState<'hls-m3u8' | 'youtube-live'>('hls-m3u8');
  const [quickStreamUrl, setQuickStreamUrl] = useState('');
  const [quickStreamTitle, setQuickStreamTitle] = useState('');
  const [quickStreamError, setQuickStreamError] = useState('');
  const [textEditorTab, setTextEditorTab] = useState<'badge' | 'ticker'>('badge');
  const [editingTickerItemId, setEditingTickerItemId] = useState<string | null>(null);
  const [editingTickerDraft, setEditingTickerDraft] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [isStreamBuffering, setIsStreamBuffering] = useState(false);
  const [streamReloadNonce, setStreamReloadNonce] = useState(0);
  const [logoImgError, setLogoImgError] = useState(false);

  const playerFrameRef = useRef<HTMLDivElement>(null);
  const videoElementRef = useRef<HTMLVideoElement>(null);
  const youtubeIframeRef = useRef<HTMLIFrameElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);

  const ytTarget = useMemo(
    () => (currentVideo?.videoUrl ? extractYouTubeTarget(currentVideo.videoUrl) : null),
    [currentVideo?.videoUrl]
  );
  const isYouTubeLive = Boolean(
    currentVideo &&
      ytTarget &&
      (currentVideo.sourceType === 'youtube-live' || Boolean(ytTarget))
  );
  const isHlsStream = Boolean(
    currentVideo?.videoUrl &&
      !isYouTubeLive &&
      (currentVideo.sourceType === 'hls-m3u8' || isM3u8Url(currentVideo.videoUrl))
  );
  const hasDirectVideoFile =
    Boolean(currentVideo?.videoUrl) && !isYouTubeLive && !videoError;
  const isLiveBroadcastSource = Boolean(
    currentVideo?.isLiveStream || isYouTubeLive || isHlsStream
  );

  const youtubeEmbedSrc = useMemo(() => {
    if (!isYouTubeLive || !ytTarget) return '';
    return buildYouTubeEmbedUrl(ytTarget, {
      autoplay: isPlaying,
      muted: isMuted,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isYouTubeLive, ytTarget?.videoId, ytTarget?.channelId, currentVideo?.id, streamReloadNonce]);

  // Reset elapsed time when video changes
  useEffect(() => {
    setElapsedSec(0);
    setVideoError(false);
    setIsStreamBuffering(false);
  }, [currentVideo?.id, currentVideo?.videoUrl]);

  // Reset logo error if URL changes
  useEffect(() => {
    setLogoImgError(false);
  }, [logoConfig.imageUrl]);

  // Auto-advance timer for studio feeds (or live YouTube ticker elapsed counter)
  useEffect(() => {
    if (!isPlaying || !currentVideo || (hasDirectVideoFile && !isYouTubeLive)) return;

    const timer = window.setInterval(() => {
      setElapsedSec((prev) => {
        if (!isLiveBroadcastSource && prev + 1 >= currentVideo.durationSec) {
          if (autoAdvance) {
            onNextVideo();
          }
          return 0;
        }
        return prev + 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [
    isPlaying,
    currentVideo,
    hasDirectVideoFile,
    isYouTubeLive,
    isLiveBroadcastSource,
    autoAdvance,
    onNextVideo,
  ]);

  // HLS (.m3u8) attachment & lifecycle via hls.js
  useEffect(() => {
    const videoEl = videoElementRef.current;
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (!isHlsStream || !videoEl || !currentVideo?.videoUrl || videoError) {
      return;
    }

    const streamUrl = currentVideo.videoUrl;
    setIsStreamBuffering(true);

    if (Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
      });
      hlsRef.current = hls;
      let recoveredOnce = false;

      hls.loadSource(streamUrl);
      hls.attachMedia(videoEl);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setIsStreamBuffering(false);
        if (isPlaying) {
          videoEl.play().catch(() => {});
        }
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (!data.fatal) return;
        if (!recoveredOnce && data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          recoveredOnce = true;
          hls.startLoad();
        } else if (!recoveredOnce && data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          recoveredOnce = true;
          hls.recoverMediaError();
        } else {
          setIsStreamBuffering(false);
          setVideoError(true);
          hls.destroy();
          hlsRef.current = null;
        }
      });

      return () => {
        hls.destroy();
        hlsRef.current = null;
      };
    }

    if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
      videoEl.src = streamUrl;
      setIsStreamBuffering(false);
      if (isPlaying) {
        videoEl.play().catch(() => {});
      }
      return;
    }

    setIsStreamBuffering(false);
    setVideoError(true);
  }, [isHlsStream, currentVideo?.videoUrl, videoError, streamReloadNonce]);

  // Map selected quality level to active HLS levels
  useEffect(() => {
    const hls = hlsRef.current;
    if (!hls || !hls.levels || hls.levels.length === 0) return;
    if (quality === 'auto') {
      hls.currentLevel = -1;
      return;
    }
    const targetHeight = Number.parseInt(quality, 10);
    const matchedIdx = hls.levels.findIndex((lvl) => lvl.height === targetHeight);
    if (matchedIdx >= 0) {
      hls.currentLevel = matchedIdx;
    }
  }, [quality]);

  // Sync HTML5 video play/pause/mute with graceful autoplay fallback
  useEffect(() => {
    const el = videoElementRef.current;
    if (!el || !hasDirectVideoFile) return;
    el.muted = isMuted;
    el.volume = Math.max(0, Math.min(1, volume / 100));
    if (isPlaying) {
      const playPromise = el.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise
          .then(() => {
            if (!isMuted) setAudioNeedsGesture(false);
          })
          .catch(() => {
            if (!isMuted) {
              el.muted = true;
              setAudioNeedsGesture(true);
              el.play().catch(() => {});
            }
          });
      }
    } else {
      el.pause();
    }
  }, [isPlaying, isMuted, volume, hasDirectVideoFile, currentVideo?.videoUrl]);

  // Sync YouTube Live iframe play/pause/mute via postMessage
  const syncYouTubeAudioAndPlay = () => {
    if (!isYouTubeLive) return;
    const win = youtubeIframeRef.current?.contentWindow;
    if (!win) return;
    const sendCmd = (func: string, args: unknown[] = []) => {
      win.postMessage(
        JSON.stringify({ event: 'command', func, args }),
        '*'
      );
    };
    sendCmd(isMuted ? 'mute' : 'unMute');
    sendCmd('setVolume', [volume]);
    sendCmd(isPlaying ? 'playVideo' : 'pauseVideo');
  };

  useEffect(() => {
    syncYouTubeAudioAndPlay();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isYouTubeLive, isPlaying, isMuted, volume]);

  // Web Audio broadcast bed for built-in studio & FM radio feeds (when no external video/YouTube URL)
  useEffect(() => {
    const shouldPlayStudioAudio =
      !hasDirectVideoFile && !isYouTubeLive && isPlaying && !isMuted && volume > 0;

    if (!shouldPlayStudioAudio) {
      if (masterGainRef.current && audioCtxRef.current) {
        try {
          masterGainRef.current.gain.setTargetAtTime(
            0,
            audioCtxRef.current.currentTime,
            0.05
          );
        } catch {
          // Ignore disposed context
        }
      }
      if (!isPlaying || isMuted) {
        setAudioNeedsGesture(false);
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    let ctx = audioCtxRef.current;
    if (!ctx || ctx.state === 'closed') {
      ctx = new AudioCtx();
      audioCtxRef.current = ctx;
    }

    const masterGain = ctx.createGain();
    const targetGain = (volume / 100) * (channelKind === 'radio' ? 0.14 : 0.09);
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(
      Math.max(0.001, targetGain),
      ctx.currentTime + 0.35
    );
    masterGain.connect(ctx.destination);
    masterGainRef.current = masterGain;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(channelKind === 'radio' ? 780 : 620, ctx.currentTime);
    filter.Q.setValueAtTime(1.2, ctx.currentTime);
    filter.connect(masterGain);

    // Warm harmonic studio broadcast pad (gentle chord bed)
    const freqs =
      channelKind === 'radio' ? [146.83, 220.0, 293.66] : [130.81, 196.0, 261.63];
    const oscs: OscillatorNode[] = [];
    freqs.forEach((f, idx) => {
      const osc = ctx!.createOscillator();
      const oscGain = ctx!.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, ctx!.currentTime);
      oscGain.gain.setValueAtTime(idx === 0 ? 0.45 : 0.22, ctx!.currentTime);
      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start();
      oscs.push(osc);
    });

    // Subtle LFO shimmer for broadcast atmosphere
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.28, ctx.currentTime);
    lfoGain.gain.setValueAtTime(180, ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    // Soft broadcast on-air ident chime
    const chimeNotes =
      channelKind === 'radio' ? [587.33, 739.99, 880] : [523.25, 659.25, 783.99];
    chimeNotes.forEach((note, idx) => {
      const startAt = ctx!.currentTime + idx * 0.14;
      const cOsc = ctx!.createOscillator();
      const cGain = ctx!.createGain();
      cOsc.type = 'sine';
      cOsc.frequency.setValueAtTime(note, startAt);
      cGain.gain.setValueAtTime(0.0001, startAt);
      cGain.gain.linearRampToValueAtTime(0.22, startAt + 0.03);
      cGain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.65);
      cOsc.connect(cGain);
      cGain.connect(masterGain);
      cOsc.start(startAt);
      cOsc.stop(startAt + 0.7);
    });

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => setAudioNeedsGesture(false))
        .catch(() => setAudioNeedsGesture(true));
      // Double-check state synchronously shortly after in case browser keeps it suspended without gesture
      window.setTimeout(() => {
        if (ctx && ctx.state === 'suspended') {
          setAudioNeedsGesture(true);
        } else {
          setAudioNeedsGesture(false);
        }
      }, 150);
    } else {
      setAudioNeedsGesture(false);
    }

    return () => {
      try {
        oscs.forEach((o) => {
          o.stop();
          o.disconnect();
        });
        lfo.stop();
        lfo.disconnect();
        filter.disconnect();
        masterGain.disconnect();
      } catch {
        // Ignore cleanup errors
      }
      if (masterGainRef.current === masterGain) {
        masterGainRef.current = null;
      }
    };
  }, [hasDirectVideoFile, isYouTubeLive, isPlaying, isMuted, channelKind]);

  // Smoothly update Web Audio volume when slider moves
  useEffect(() => {
    const ctx = audioCtxRef.current;
    const gain = masterGainRef.current;
    if (!ctx || !gain) return;
    const target =
      isMuted || !isPlaying
        ? 0
        : (volume / 100) * (channelKind === 'radio' ? 0.14 : 0.09);
    try {
      gain.gain.setTargetAtTime(target, ctx.currentTime, 0.06);
    } catch {
      // Ignore
    }
  }, [volume, isMuted, isPlaying, channelKind]);

  const unlockAudioContextSync = () => {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new AudioCtx();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
  };

  const handleEnableBroadcastAudio = () => {
    const nextVol = volume > 0 ? volume : 80;
    if (volume === 0) setVolume(nextVol);
    setIsMuted(false);
    setAudioNeedsGesture(false);
    unlockAudioContextSync();
    if (!isPlaying) {
      onTogglePlay();
    }

    const el = videoElementRef.current;
    if (el && hasDirectVideoFile) {
      el.muted = false;
      el.volume = nextVol / 100;
      el.play().catch(() => {});
    }

    if (isYouTubeLive) {
      const win = youtubeIframeRef.current?.contentWindow;
      if (win) {
        win.postMessage(JSON.stringify({ event: 'command', func: 'unMute', args: [] }), '*');
        win.postMessage(
          JSON.stringify({ event: 'command', func: 'setVolume', args: [nextVol] }),
          '*'
        );
        win.postMessage(JSON.stringify({ event: 'command', func: 'playVideo', args: [] }), '*');
      }
    }
  };

  const handleToggleAudioMute = () => {
    if (isMuted || audioNeedsGesture) {
      handleEnableBroadcastAudio();
    } else {
      setIsMuted(true);
    }
  };

  // Animated studio-feed broadcast canvas renderer
  useEffect(() => {
    if (hasDirectVideoFile || isYouTubeLive || !currentVideo) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animFrame = 0;
    let startTime: number | null = null;
    let isDisposed = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    let imgLoaded = false;

    const radioLogoImg = new Image();
    radioLogoImg.crossOrigin = 'anonymous';
    let radioLogoLoaded = false;

    const scaleFactor =
      quality === '360p' ? 0.45 : quality === '480p' ? 0.65 : quality === '720p' ? 0.85 : 1;
    canvas.width = Math.round(1280 * scaleFactor);
    canvas.height = Math.round(720 * scaleFactor);

    const draw = (now: number) => {
      if (startTime === null) {
        startTime = now;
      }
      const t = Math.max(0, (now - startTime) / 1000);
      const w = canvas.width;
      const h = canvas.height;

      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, w, h);

      if (imgLoaded && img.naturalWidth > 0 && img.naturalHeight > 0) {
        // Gentle documentary Ken Burns pan/zoom when playing
        const motionOffset = isPlaying ? Math.sin(t * 0.25) * 0.03 : 0;
        const zoom = isPlaying ? 1.06 + Math.sin(t * 0.15) * 0.03 : 1.04;
        const imgAspect = img.naturalWidth / img.naturalHeight;
        const canvasAspect = w / h;

        let drawW = w * zoom;
        let drawH = h * zoom;
        if (imgAspect > canvasAspect) {
          drawW = drawH * imgAspect;
        } else {
          drawH = drawW / imgAspect;
        }
        const dx = (w - drawW) / 2 + motionOffset * w;
        const dy = (h - drawH) / 2;

        ctx.drawImage(img, dx, dy, drawW, drawH);
      } else {
        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(1, '#1e293b');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      // Contrast scrim for crisp broadcast overlays
      const scrim = ctx.createLinearGradient(0, 0, 0, h);
      scrim.addColorStop(0, 'rgba(2, 6, 23, 0.48)');
      scrim.addColorStop(0.35, 'rgba(2, 6, 23, 0.12)');
      scrim.addColorStop(0.7, 'rgba(2, 6, 23, 0.22)');
      scrim.addColorStop(1, 'rgba(2, 6, 23, 0.82)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, w, h);

      // Live FM Radio Studio Spectrum Overlay when channelKind === 'radio'
      if (channelKind === 'radio') {
        if (radioGrayBackground) {
          const grayGrad = ctx.createRadialGradient(
            w / 2,
            h * 0.4,
            w * 0.04,
            w / 2,
            h * 0.5,
            w * 0.72
          );
          grayGrad.addColorStop(0, '#64748b');
          grayGrad.addColorStop(0.45, '#475569');
          grayGrad.addColorStop(1, '#334155');
          ctx.fillStyle = grayGrad;
          ctx.fillRect(0, 0, w, h);
        } else {
          ctx.fillStyle = 'rgba(2, 6, 23, 0.62)';
          ctx.fillRect(0, 0, w, h);
        }

        const hasCenterRadioLogo = Boolean(
          logoConfig.enabled &&
            radioCenterLogo &&
            radioLogoLoaded &&
            radioLogoImg.naturalWidth > 0 &&
            radioLogoImg.naturalHeight > 0
        );

        const cx = w / 2;
        const ringCenterY = hasCenterRadioLogo ? h * 0.27 : h * 0.42;

        // Subtle animated radio signal rings
        for (let r = 0; r < 3; r++) {
          const rawPulse = isPlaying ? t * 0.55 + r * 0.33 : r * 0.33;
          const pulse = ((rawPulse % 1) + 1) % 1;
          const radius = Math.max(1, w * 0.055 + pulse * (w * 0.16));
          ctx.beginPath();
          ctx.arc(cx, ringCenterY, radius, 0, Math.PI * 2);
          ctx.strokeStyle = radioGrayBackground
            ? `rgba(226, 232, 240, ${(1 - pulse) * 0.42})`
            : `rgba(56, 189, 248, ${(1 - pulse) * 0.35})`;
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        // Centered Radio Broadcast Logo Emblem
        if (hasCenterRadioLogo) {
          const boxSize = Math.round(h * 0.21);
          const half = boxSize / 2;
          ctx.save();
          ctx.globalAlpha = Math.max(0.4, Math.min(1, logoConfig.opacity));
          ctx.beginPath();
          ctx.arc(cx, ringCenterY, half + 6, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.45)';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(cx, ringCenterY, half, 0, Math.PI * 2);
          ctx.clip();

          const lAspect = radioLogoImg.naturalWidth / radioLogoImg.naturalHeight;
          let lw = boxSize;
          let lh = boxSize;
          if (lAspect > 1) {
            lh = boxSize / lAspect;
          } else {
            lw = boxSize * lAspect;
          }
          ctx.drawImage(radioLogoImg, cx - lw / 2, ringCenterY - lh / 2, lw, lh);
          ctx.restore();
        }

        // Frequency Pill & Station Name
        const freqY = hasCenterRadioLogo ? h * 0.46 : ringCenterY - h * 0.04;
        const nameY = hasCenterRadioLogo ? h * 0.55 : ringCenterY + h * 0.06;

        ctx.textAlign = 'center';
        ctx.direction = 'ltr';
        ctx.fillStyle = radioGrayBackground ? '#e0f2fe' : '#38bdf8';
        ctx.font = `700 ${Math.round(w * 0.036)}px "IBM Plex Mono", monospace`;
        ctx.fillText(channelFrequency || '94.5 FM · DAB+', cx, freqY);

        ctx.direction = 'rtl';
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 ${Math.round(w * 0.028)}px "Cairo", "IBM Plex Sans Arabic", sans-serif`;
        ctx.fillText(channelName || 'إذاعة البث الرقمي', cx, nameY);

        // Live Audio Equalizer Spectrum Bars
        const barCount = 34;
        const barWidth = Math.max(4, w * 0.011);
        const barGap = barWidth * 0.65;
        const totalBarsW = barCount * (barWidth + barGap);
        const startX = cx - totalBarsW / 2;
        const baseY = h * 0.72;

        for (let i = 0; i < barCount; i++) {
          const amp = isPlaying
            ? 0.25 +
              0.75 *
                Math.abs(
                  Math.sin(t * 4.2 + i * 0.48) * Math.cos(t * 2.1 - i * 0.22)
                )
            : 0.18;
          const barH = Math.max(8, h * 0.16 * amp);
          const bx = startX + i * (barWidth + barGap);
          const by = baseY - barH / 2;
          const gradBar = ctx.createLinearGradient(0, by, 0, by + barH);
          gradBar.addColorStop(0, '#38bdf8');
          gradBar.addColorStop(1, identity.accentColor || '#0284c7');
          ctx.fillStyle = gradBar;
          ctx.fillRect(bx, by, barWidth, barH);
        }
      }

      if (isPlaying && !isDisposed) {
        animFrame = requestAnimationFrame(draw);
      }
    };

    img.onload = () => {
      imgLoaded = true;
      if (!isPlaying && !isDisposed) {
        animFrame = requestAnimationFrame(draw);
      }
    };
    img.src = currentVideo.thumbnailUrl;

    radioLogoImg.onload = () => {
      radioLogoLoaded = true;
      if (!isPlaying && !isDisposed) {
        animFrame = requestAnimationFrame(draw);
      }
    };
    if (channelKind === 'radio' && logoConfig.imageUrl) {
      radioLogoImg.src = logoConfig.imageUrl;
    }

    animFrame = requestAnimationFrame(draw);
    return () => {
      isDisposed = true;
      cancelAnimationFrame(animFrame);
    };
  }, [
    currentVideo,
    hasDirectVideoFile,
    isPlaying,
    quality,
    channelKind,
    channelName,
    channelFrequency,
    identity.accentColor,
    radioGrayBackground,
    radioCenterLogo,
    logoConfig.enabled,
    logoConfig.imageUrl,
    logoConfig.opacity,
  ]);

  const handleToggleFullscreen = () => {
    const el = playerFrameRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const activeBarsCount =
    (tickerConfig.enabled ? 1 : 0) + (tickerConfig.breakingEnabled ? 1 : 0);

  const tickerScale = tickerConfig.tickerScale ?? 100;
  const scaleRatio = tickerScale / 100;
  const textScaleRatio = (screenText?.textScale ?? 100) / 100;
  const screenTextFontStyle = {
    fontFamily: `"${screenText?.fontFamily ?? 'Cairo'}", "IBM Plex Sans Arabic", sans-serif`,
  };
  const barHeightPx = Math.max(16, Math.round(44 * scaleRatio));
  const tickerFontPx = Math.max(7, Math.round(13 * scaleRatio * textScaleRatio));
  const badgeFontPx = Math.max(10, Math.round(13 * textScaleRatio));
  const totalDockHeightPx =
    activeBarsCount === 2
      ? barHeightPx * 2 + 14
      : activeBarsCount === 1
      ? barHeightPx + 10
      : 0;

  const bottomOffsetPx = totalDockHeightPx > 0 ? totalDockHeightPx + 12 : 16;

  const logoPositionClass = {
    'top-right': 'top-4 right-4',
    'top-left': 'top-4 left-4',
    'bottom-right': 'right-4',
    'bottom-left': 'left-4',
  }[logoConfig.position];

  const isBottomLogo =
    logoConfig.position === 'bottom-right' || logoConfig.position === 'bottom-left';

  const activeTickerItems = tickerConfig.items.filter((i) => i.active);
  const breakingItems = activeTickerItems.filter((i) => i.label === 'عاجل');
  const generalNewsItems = activeTickerItems.filter((i) => i.label !== 'عاجل');
  const blueBarItems = generalNewsItems.length > 0 ? generalNewsItems : activeTickerItems;

  const buildTickerLoop = (
    items: { id: string; label?: string; text: string }[]
  ) => {
    const safeItems =
      items.length > 0
        ? items
        : [
            {
              id: 'fallback',
              label: '',
              text: 'أهلاً بكم في البث المفتوح لقناة مدار الفضائية المجانية بدون حقوق',
            },
          ];
    const totalChars = safeItems.reduce((acc, item) => acc + item.text.length + 12, 0);
    const repeatCount = Math.min(8, Math.max(2, Math.ceil(260 / Math.max(totalChars, 24))));
    const loopItems: { key: string; label?: string; text: string }[] = [];
    for (let r = 0; r < repeatCount; r++) {
      for (const item of safeItems) {
        loopItems.push({
          key: `${r}-${item.id}`,
          label: item.label,
          text: item.text,
        });
      }
    }
    const renderedChars = totalChars * repeatCount;
    const durationSec = Math.max(
      18,
      Math.round((renderedChars / 220) * tickerConfig.speedSec)
    );
    return { loopItems, durationSec };
  };

  const redTickerLoop = buildTickerLoop(
    breakingItems.length > 0
      ? breakingItems.map((i) => ({ id: i.id, text: i.text }))
      : [
          {
            id: 'breaking-fallback',
            text: 'بث عاجل ومباشر على شاشة مدار البث الحر — تغطية مفتوحة على مدار الساعة',
          },
        ]
  );
  const blueTickerLoop = buildTickerLoop(
    blueBarItems.map((i) => ({ id: i.id, label: i.label, text: i.text }))
  );
  const progressPct =
    currentVideo && currentVideo.durationSec > 0
      ? Math.min(100, (elapsedSec / currentVideo.durationSec) * 100)
      : 0;

  const activeQualityMeta =
    QUALITY_OPTIONS.find((q) => q.value === quality) ?? QUALITY_OPTIONS[0];
  const radiusClass = getRadiusClass(identity.radiusStyle);
  const btnRadiusClass = getButtonRadiusClass(identity.radiusStyle);

  const isCinemaFrame = identity.layoutVariant.includes('سينما');

  return (
    <section style={getIdentityInlineStyle(identity)} className="space-y-6">
      {/* Main Broadcast Stage + Next-Up Sidebar */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Live TV Viewport */}
        <div className="xl:col-span-9 flex flex-col">
          <div
            ref={playerFrameRef}
            className={`relative overflow-hidden bg-slate-950 border border-slate-800 ${
              isCinemaFrame ? 'shadow-2xl' : 'shadow-sm'
            } ${isFullscreen ? 'rounded-none h-screen flex flex-col justify-between' : radiusClass}`}
          >
            {/* 16:9 Screen Stage */}
            <div className="relative aspect-video w-full bg-slate-950 overflow-hidden">
              {isYouTubeLive && youtubeEmbedSrc ? (
                <iframe
                  ref={youtubeIframeRef}
                  src={youtubeEmbedSrc}
                  onLoad={syncYouTubeAudioAndPlay}
                  title={currentVideo?.title || 'يوتيوب لايف'}
                  className="w-full h-full border-0 block"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              ) : hasDirectVideoFile ? (
                <>
                  <video
                    ref={videoElementRef}
                    src={isHlsStream ? undefined : currentVideo.videoUrl}
                    className="w-full h-full object-cover"
                    playsInline
                    onWaiting={() => setIsStreamBuffering(true)}
                    onPlaying={() => setIsStreamBuffering(false)}
                    onError={() => {
                      setIsStreamBuffering(false);
                      setVideoError(true);
                    }}
                    onTimeUpdate={(e) => setElapsedSec(e.currentTarget.currentTime)}
                    onEnded={() => {
                      if (autoAdvance && !isLiveBroadcastSource) onNextVideo();
                    }}
                  />
                  {isStreamBuffering && (
                    <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/45 pointer-events-none">
                      <div className="px-3.5 py-2 rounded-lg bg-slate-900/90 border border-slate-700 text-xs font-semibold text-white">
                        جاري تحميل بث M3U8...
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <canvas
                  ref={canvasRef}
                  className="w-full h-full object-cover block"
                  aria-label={currentVideo?.title}
                />
              )}

              {videoError && currentVideo?.videoUrl && (
                <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 bg-slate-950/90 border border-red-500/50 text-white px-3.5 py-2 rounded-lg text-xs shadow-lg">
                  <span>تعذر تحميل رابط البث المباشر (تأكد من صحة الرابط أو صلاحية CORS).</span>
                  <button
                    type="button"
                    onClick={() => {
                      setVideoError(false);
                      setStreamReloadNonce((n) => n + 1);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 bg-red-600 hover:bg-red-500 rounded-md font-semibold shrink-0"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>إعادة المحاولة</span>
                  </button>
                </div>
              )}

              {/* Quick Tap-to-Unmute Overlay when muted or browser requires gesture */}
              {(isMuted || audioNeedsGesture || !isPlaying) && !showLogoDpad && (
                <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20">
                  <button
                    type="button"
                    onClick={handleEnableBroadcastAudio}
                    className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-slate-950/85 hover:bg-slate-900 text-white border border-amber-400/70 shadow-lg backdrop-blur-sm text-xs font-bold transition-colors whitespace-nowrap"
                  >
                    <Volume2 className="w-4 h-4 text-amber-400" />
                    <span>تشغيل صوت البث</span>
                  </button>
                </div>
              )}

              {/* Channel Logo & Attached Text Badge ("مباشر" / "بث تجريبي") */}
              {(() => {
                const hasBadgeText = screenBadge.enabled && Boolean(screenBadge.text.trim());
                const isBadgeBelowLogo = hasBadgeText && screenBadge.position === 'below-logo';
                const isBadgeBesideLogo =
                  hasBadgeText &&
                  !isBadgeBelowLogo &&
                  (screenBadge.position === 'beside-logo' ||
                    screenBadge.position === logoConfig.position);
                const isBadgeAttachedToLogo = isBadgeBesideLogo || isBadgeBelowLogo;

                const isLiveWord = screenBadge.text.trim() === 'مباشر';
                const badgeElement =
                  screenBadge.enabled && screenBadge.text.trim() ? (
                    <div
                      style={{
                        ...screenTextFontStyle,
                        fontSize: `${badgeFontPx}px`,
                      }}
                      className={`flex items-center gap-2 text-white font-bold whitespace-nowrap transition-all duration-200 ${
                        screenBadge.showBox
                          ? 'bg-slate-950/75 backdrop-blur-sm px-3 py-1.5 rounded-md border border-white/15'
                          : 'px-1 py-0.5 drop-shadow-[0_1px_4px_rgba(0,0,0,0.95)]'
                      }`}
                    >
                      {isLiveWord && (
                        <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shrink-0" />
                      )}
                      <span>{screenBadge.text}</span>
                    </div>
                  ) : null;

                const ratio = logoConfig.aspectRatio ?? 'auto';
                const ratioDimensions: Record<string, { w?: number; h: number }> = {
                  auto: { h: logoConfig.sizePx },
                  '9:16': { w: Math.round((logoConfig.sizePx * 9) / 16), h: logoConfig.sizePx },
                  '3:4': { w: Math.round((logoConfig.sizePx * 3) / 4), h: logoConfig.sizePx },
                  '1:1': { w: logoConfig.sizePx, h: logoConfig.sizePx },
                  '4:3': { w: Math.round((logoConfig.sizePx * 4) / 3), h: logoConfig.sizePx },
                  '16:9': { w: Math.round((logoConfig.sizePx * 16) / 9), h: logoConfig.sizePx },
                };
                const dims = ratioDimensions[ratio] ?? ratioDimensions.auto;

                return (
                  <>
                    {(logoConfig.enabled || isBadgeAttachedToLogo) && (
                      <div
                        className={`absolute z-10 pointer-events-none flex transition-all duration-75 ${
                          isBadgeBelowLogo
                            ? 'flex-col items-center gap-1.5'
                            : 'flex-row items-center gap-2.5'
                        } ${logoPositionClass} ${
                          showLogoDpad ? 'ring-2 ring-red-500/80 rounded-lg p-0.5' : ''
                        }`}
                        style={{
                          ...(isBottomLogo ? { bottom: `${bottomOffsetPx}px` } : {}),
                          transform: `translate(${logoConfig.offsetX ?? 0}px, ${logoConfig.offsetY ?? 0}px)`,
                        }}
                      >
                        {logoConfig.enabled && (
                          <div style={{ opacity: logoConfig.opacity }}>
                            {logoConfig.imageUrl && !logoImgError ? (
                              <img
                                src={logoConfig.imageUrl}
                                alt={logoConfig.channelShortName || 'شعار القناة'}
                                referrerPolicy="no-referrer"
                                onError={() => setLogoImgError(true)}
                                style={
                                  ratio === 'auto'
                                    ? {
                                        height: `${dims.h}px`,
                                        width: 'auto',
                                        maxWidth: `${Math.round((dims.h * 16) / 9)}px`,
                                        minWidth: `${Math.round((dims.h * 9) / 16)}px`,
                                      }
                                    : {
                                        width: `${dims.w}px`,
                                        height: `${dims.h}px`,
                                      }
                                }
                                className="object-contain rounded-md drop-shadow-md"
                              />
                            ) : (
                              <div
                                style={{
                                  width: `${dims.w ?? dims.h}px`,
                                  height: `${dims.h}px`,
                                  backgroundColor: identity.accentColor,
                                }}
                                className="rounded-lg flex items-center justify-center text-white font-bold shadow-md"
                              >
                                <Tv className="w-6 h-6" />
                              </div>
                            )}
                          </div>
                        )}

                        {isBadgeAttachedToLogo && badgeElement}
                      </div>
                    )}

                    {/* Independent Corner Position if user placed badge away from logo */}
                    {hasBadgeText &&
                      !isBadgeAttachedToLogo &&
                      (() => {
                        const posKey =
                          screenBadge.position === 'beside-logo' ||
                          screenBadge.position === 'below-logo'
                            ? logoConfig.position
                            : screenBadge.position;
                        const badgePosClass = {
                          'top-right': 'top-4 right-4',
                          'top-left': 'top-4 left-4',
                          'bottom-right': 'right-4',
                          'bottom-left': 'left-4',
                        }[posKey];
                        const isBottomBadge =
                          posKey === 'bottom-right' || posKey === 'bottom-left';

                        return (
                          <div
                            className={`absolute z-10 pointer-events-none transition-all duration-200 ${badgePosClass}`}
                            style={
                              isBottomBadge ? { bottom: `${bottomOffsetPx}px` } : undefined
                            }
                          >
                            {badgeElement}
                          </div>
                        );
                      })()}
                    {/* On-Screen Floating 4-Way D-Pad for Moving the Logo */}
                    {showLogoDpad && (
                      <div
                        className="absolute z-30 top-3 right-3 sm:top-4 sm:right-4"
                        style={
                          logoConfig.position === 'top-right'
                            ? { right: 'auto', left: '1rem' }
                            : undefined
                        }
                      >
                        <LogoDpadControl
                          logoConfig={logoConfig}
                          onUpdateLogo={onUpdateLogo}
                          variant="overlay"
                          onCloseOverlay={() => setShowLogoDpad(false)}
                        />
                      </div>
                    )}
                  </>
                );
              })()}

              {/* Dual Broadcast News Bars: Capsule Style 1 or Square Style 2 + Optional Liquid Glass & Custom Colors */}
              {(tickerConfig.breakingEnabled || tickerConfig.enabled) && (() => {
                const isSquareStyle = (tickerConfig.tickerStyle ?? 'capsule') === 'square';
                const isGlass = Boolean(tickerConfig.liquidGlass);
                const useCustomColors = Boolean(tickerConfig.useCustomColors);
                const breakingHex = tickerConfig.breakingColor || '#b91c1c';
                const newsHex = tickerConfig.newsColor || '#1d4ed8';
                const customTextHex = tickerConfig.textColor || '#ffffff';
                const customTextStyle = useCustomColors ? { color: customTextHex } : undefined;

                const verticalLiveTestBadge = (
                  <div
                    className="relative z-10 h-full shrink-0 overflow-hidden px-2 sm:px-3 border-l border-white/25 bg-black/20 flex items-start"
                    style={{ fontSize: `${tickerFontPx}px` }}
                    aria-label="مباشر - بث تجريبي"
                  >
                    <div className="animate-ticker-vertical-ud">
                      <div className="h-1/2 flex items-center justify-center font-extrabold whitespace-nowrap">
                        <span>مباشر</span>
                      </div>
                      <div className="h-1/2 flex items-center justify-center font-bold whitespace-nowrap">
                        <span>بث تجريبي</span>
                      </div>
                    </div>
                  </div>
                );

                return (
                  <div
                    style={screenTextFontStyle}
                    className={`absolute bottom-2 inset-x-0 z-20 flex flex-col ${
                      isSquareStyle ? 'gap-1 px-2.5 sm:px-4' : 'gap-1'
                    }`}
                  >
                    {/* Breaking News Bar */}
                    {tickerConfig.breakingEnabled &&
                      (isSquareStyle ? (
                        <div
                          className={`relative w-full overflow-hidden rounded-none transition-[height] duration-150 flex items-stretch ${
                            useCustomColors
                              ? isGlass
                                ? 'backdrop-blur-xl backdrop-saturate-150 border border-white/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_6px_18px_rgba(0,0,0,0.35)]'
                                : 'border shadow-md'
                              : isGlass
                              ? 'text-white bg-red-600/38 backdrop-blur-xl backdrop-saturate-150 border border-white/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_6px_18px_rgba(0,0,0,0.35)]'
                              : 'text-white bg-gradient-to-l from-red-800 via-red-600 to-red-700 border border-red-400/45 shadow-md'
                          }`}
                          style={{
                            height: `${barHeightPx}px`,
                            ...(useCustomColors
                              ? {
                                  color: customTextHex,
                                  ...(isGlass
                                    ? { backgroundColor: hexToRgba(breakingHex, 0.42) }
                                    : {
                                        background: `linear-gradient(to left, ${adjustHexBrightness(
                                          breakingHex,
                                          0.72
                                        )}, ${breakingHex}, ${adjustHexBrightness(
                                          breakingHex,
                                          1.12
                                        )})`,
                                        borderColor: hexToRgba(breakingHex, 0.65),
                                      }),
                                }
                              : {}),
                          }}
                        >
                          {isGlass && (
                            <div
                              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/25 via-transparent to-black/15"
                              aria-hidden="true"
                            />
                          )}
                          {/* Square Right Badge Cell */}
                          <div
                            style={{
                              fontSize: `${tickerFontPx}px`,
                              ...(useCustomColors
                                ? {
                                    backgroundColor: isGlass
                                      ? hexToRgba(adjustHexBrightness(breakingHex, 0.45), 0.45)
                                      : hexToRgba(adjustHexBrightness(breakingHex, 0.52), 0.72),
                                    borderColor: isGlass
                                      ? 'rgba(255,255,255,0.25)'
                                      : 'rgba(255,255,255,0.22)',
                                  }
                                : {}),
                            }}
                            className={`relative z-10 w-[14.5%] min-w-[54px] shrink-0 flex items-center justify-center gap-1 font-bold whitespace-nowrap px-1.5 rounded-none border-l ${
                              useCustomColors
                                ? ''
                                : isGlass
                                ? 'bg-red-950/35 border-white/25'
                                : 'bg-red-900/65 border-red-300/30'
                            }`}
                          >
                            <Radio className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              {tickerConfig.breakingBadgeText || 'عاجل'}
                            </span>
                          </div>

                          {!tickerConfig.enabled && verticalLiveTestBadge}

                          {/* Square Left Marquee Cell */}
                          <div
                            dir="ltr"
                            className="ticker-clip-square ticker-container relative z-10 flex-1 min-w-0 overflow-hidden flex items-center mx-1.5"
                          >
                            <div
                              className="animate-ticker-rtl font-bold leading-tight"
                              style={
                                {
                                  '--ticker-duration': `${redTickerLoop.durationSec}s`,
                                  fontSize: `${tickerFontPx}px`,
                                } as React.CSSProperties
                              }
                            >
                              {[0, 1].map((copyIdx) => (
                                <div
                                  key={copyIdx}
                                  dir="rtl"
                                  className="flex items-center gap-6 pe-6 min-w-[100cqw] shrink-0"
                                  aria-hidden={copyIdx === 1}
                                >
                                  {redTickerLoop.loopItems.map((item) => (
                                    <span
                                      key={`${copyIdx}-${item.key}`}
                                      className="inline-flex items-center gap-3 shrink-0"
                                    >
                                      <span>{item.text}</span>
                                      <span
                                        className={`px-1.5 ${
                                          useCustomColors ? 'opacity-75' : 'text-red-200/80'
                                        }`}
                                        aria-hidden="true"
                                      >
                                        ◆
                                      </span>
                                    </span>
                                  ))}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div
                          className="relative w-full overflow-hidden transition-[height] duration-150 drop-shadow-[0_2px_6px_rgba(0,0,0,0.4)]"
                          style={{ height: `${barHeightPx}px` }}
                        >
                          {isGlass ? (
                            <>
                              {/* Right Liquid Glass Capsule */}
                              <div
                                className={`absolute inset-y-[1px] right-[3.4%] w-[13.8%] rounded-full backdrop-blur-xl backdrop-saturate-150 border border-white/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_4px_14px_rgba(0,0,0,0.3)] overflow-hidden ${
                                  useCustomColors ? '' : 'bg-red-600/45'
                                }`}
                                style={
                                  useCustomColors
                                    ? { backgroundColor: hexToRgba(breakingHex, 0.48) }
                                    : undefined
                                }
                              >
                                <div className="absolute inset-0 bg-gradient-to-b from-white/25 via-transparent to-black/15" />
                              </div>
                              {/* Left Liquid Glass Capsule */}
                              <div
                                className={`absolute inset-y-[1px] left-[3.4%] right-[17.9%] rounded-full backdrop-blur-xl backdrop-saturate-150 border border-white/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_4px_14px_rgba(0,0,0,0.3)] overflow-hidden ${
                                  useCustomColors ? '' : 'bg-red-600/38'
                                }`}
                                style={
                                  useCustomColors
                                    ? { backgroundColor: hexToRgba(breakingHex, 0.38) }
                                    : undefined
                                }
                              >
                                <div className="absolute inset-0 bg-gradient-to-b from-white/25 via-transparent to-black/15" />
                              </div>
                            </>
                          ) : useCustomColors ? (
                            <>
                              {/* Right Custom Solid Capsule */}
                              <div
                                className="absolute inset-y-[1px] right-[3.4%] w-[13.8%] rounded-full border border-white/30 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_4px_12px_rgba(0,0,0,0.3)] overflow-hidden"
                                style={{
                                  background: `linear-gradient(180deg, ${adjustHexBrightness(
                                    breakingHex,
                                    1.12
                                  )} 0%, ${breakingHex} 55%, ${adjustHexBrightness(
                                    breakingHex,
                                    0.72
                                  )} 100%)`,
                                }}
                              />
                              {/* Left Custom Solid Capsule */}
                              <div
                                className="absolute inset-y-[1px] left-[3.4%] right-[17.9%] rounded-full border border-white/30 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_4px_12px_rgba(0,0,0,0.3)] overflow-hidden"
                                style={{
                                  background: `linear-gradient(180deg, ${adjustHexBrightness(
                                    breakingHex,
                                    1.08
                                  )} 0%, ${breakingHex} 55%, ${adjustHexBrightness(
                                    breakingHex,
                                    0.78
                                  )} 100%)`,
                                }}
                              />
                            </>
                          ) : (
                            <img
                              src="/assets/aistudio/________________df540e32.png"
                              alt=""
                              aria-hidden="true"
                              className="absolute left-0 top-1/2 -translate-y-1/2 w-full max-w-none pointer-events-none select-none"
                              style={{ height: '1067%' }}
                            />
                          )}
                          <div
                            className={`relative z-10 h-full w-full ${
                              useCustomColors ? '' : 'text-white'
                            }`}
                            style={customTextStyle}
                          >
                            {/* Right Capsule: Breaking Badge */}
                            <div
                              style={{ fontSize: `${tickerFontPx}px` }}
                              className="absolute inset-y-0 right-[3.4%] w-[13.8%] flex items-center justify-center gap-1 font-bold whitespace-nowrap px-1.5"
                            >
                              <Radio className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">
                                {tickerConfig.breakingBadgeText || 'عاجل'}
                              </span>
                            </div>

                            {/* Left Capsule Safe Clip Zone (extra-clean edge inset inside rounded ends) */}
                            <div
                              dir="rtl"
                              className="absolute inset-y-0 left-[5.6%] right-[19.4%] flex items-stretch overflow-hidden"
                            >
                              {!tickerConfig.enabled && verticalLiveTestBadge}
                              <div
                                dir="ltr"
                                className="ticker-clip ticker-container flex-1 min-w-0 h-full overflow-hidden flex items-center"
                              >
                                <div
                                  className="animate-ticker-rtl font-bold leading-tight"
                                  style={
                                    {
                                      '--ticker-duration': `${redTickerLoop.durationSec}s`,
                                      fontSize: `${tickerFontPx}px`,
                                    } as React.CSSProperties
                                  }
                                >
                                  {[0, 1].map((copyIdx) => (
                                    <div
                                      key={copyIdx}
                                      dir="rtl"
                                      className="flex items-center gap-6 pe-6 min-w-[100cqw] shrink-0"
                                      aria-hidden={copyIdx === 1}
                                    >
                                      {redTickerLoop.loopItems.map((item) => (
                                        <span
                                          key={`${copyIdx}-${item.key}`}
                                          className="inline-flex items-center gap-3 shrink-0"
                                        >
                                          <span>{item.text}</span>
                                          <span
                                            className={`px-1.5 ${
                                              useCustomColors ? 'opacity-75' : 'text-red-200/80'
                                            }`}
                                            aria-hidden="true"
                                          >
                                            ◆
                                          </span>
                                        </span>
                                      ))}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}

                    {/* General News Bar + Live Clock */}
                    {tickerConfig.enabled &&
                      (isSquareStyle ? (
                        <div
                          className={`relative w-full overflow-hidden rounded-none transition-[height] duration-150 flex items-stretch ${
                            useCustomColors
                              ? isGlass
                                ? 'backdrop-blur-xl backdrop-saturate-150 border border-white/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_6px_18px_rgba(0,0,0,0.35)]'
                                : 'border shadow-md'
                              : isGlass
                              ? 'text-white bg-blue-600/35 backdrop-blur-xl backdrop-saturate-150 border border-white/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_6px_18px_rgba(0,0,0,0.35)]'
                              : 'text-white bg-gradient-to-l from-blue-900 via-blue-700 to-blue-600 border border-blue-400/45 shadow-md'
                          }`}
                          style={{
                            height: `${barHeightPx}px`,
                            ...(useCustomColors
                              ? {
                                  color: customTextHex,
                                  ...(isGlass
                                    ? { backgroundColor: hexToRgba(newsHex, 0.38) }
                                    : {
                                        background: `linear-gradient(to left, ${adjustHexBrightness(
                                          newsHex,
                                          0.72
                                        )}, ${newsHex}, ${adjustHexBrightness(
                                          newsHex,
                                          1.12
                                        )})`,
                                        borderColor: hexToRgba(newsHex, 0.65),
                                      }),
                                }
                              : {}),
                          }}
                        >
                          {isGlass && (
                            <div
                              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/25 via-transparent to-black/15"
                              aria-hidden="true"
                            />
                          )}
                          {/* Square Right Clock Cell */}
                          <div
                            style={{
                              containerType: 'inline-size',
                              ...(useCustomColors
                                ? {
                                    backgroundColor: isGlass
                                      ? hexToRgba(adjustHexBrightness(newsHex, 0.45), 0.42)
                                      : hexToRgba(adjustHexBrightness(newsHex, 0.52), 0.68),
                                    borderColor: isGlass
                                      ? 'rgba(255,255,255,0.25)'
                                      : 'rgba(255,255,255,0.22)',
                                  }
                                : {}),
                            }}
                            className={`relative z-10 w-[14.5%] min-w-[54px] shrink-0 flex items-center justify-center px-1.5 overflow-hidden rounded-none border-l ${
                              useCustomColors
                                ? ''
                                : isGlass
                                ? 'bg-blue-950/35 border-white/25'
                                : 'bg-blue-950/60 border-blue-300/30'
                            }`}
                          >
                            {clockConfig.enabled && clockConfig.showOnBroadcastScreen ? (
                              <RegionalClocks
                                config={clockConfig}
                                tickerDock
                                scale={scaleRatio}
                                textScale={textScaleRatio}
                                fontFamily={screenText?.fontFamily}
                                textColor={useCustomColors ? customTextHex : undefined}
                              />
                            ) : (
                              <span
                                style={{ fontSize: `${tickerFontPx}px` }}
                                className="font-bold truncate"
                              >
                                {tickerConfig.newsBadgeText || 'شريط الأخبار'}
                              </span>
                            )}
                          </div>

                          {/* Animated Vertical "مباشر" / "بث تجريبي" Cell Inside News Bar */}
                          {verticalLiveTestBadge}

                          {/* Square Left Marquee Cell */}
                          <div
                            dir="ltr"
                            className="ticker-clip-square ticker-container relative z-10 flex-1 min-w-0 overflow-hidden flex items-center mx-1.5"
                          >
                            <div
                              className="animate-ticker-rtl font-medium leading-tight"
                              style={
                                {
                                  '--ticker-duration': `${blueTickerLoop.durationSec}s`,
                                  fontSize: `${tickerFontPx}px`,
                                } as React.CSSProperties
                              }
                            >
                              {[0, 1].map((copyIdx) => (
                                <div
                                  key={copyIdx}
                                  dir="rtl"
                                  className="flex items-center gap-6 pe-6 min-w-[100cqw] shrink-0"
                                  aria-hidden={copyIdx === 1}
                                >
                                  {blueTickerLoop.loopItems.map((item) => (
                                    <span
                                      key={`${copyIdx}-${item.key}`}
                                      className="inline-flex items-center gap-2.5 shrink-0"
                                    >
                                      {item.label && (
                                        <span className="font-bold text-amber-300">
                                          [{item.label}]
                                        </span>
                                      )}
                                      <span>{item.text}</span>
                                      <span
                                        className={`px-1.5 ${
                                          useCustomColors ? 'opacity-70' : 'text-blue-200/70'
                                        }`}
                                        aria-hidden="true"
                                      >
                                        ◆
                                      </span>
                                    </span>
                                  ))}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div
                          className="relative w-full overflow-hidden transition-[height] duration-150 drop-shadow-[0_2px_6px_rgba(0,0,0,0.4)]"
                          style={{ height: `${barHeightPx}px` }}
                        >
                          {isGlass ? (
                            <>
                              {/* Right Liquid Glass Capsule */}
                              <div
                                className={`absolute inset-y-[1px] right-[3.4%] w-[13.8%] rounded-full backdrop-blur-xl backdrop-saturate-150 border border-white/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_4px_14px_rgba(0,0,0,0.3)] overflow-hidden ${
                                  useCustomColors ? '' : 'bg-blue-600/45'
                                }`}
                                style={
                                  useCustomColors
                                    ? { backgroundColor: hexToRgba(newsHex, 0.48) }
                                    : undefined
                                }
                              >
                                <div className="absolute inset-0 bg-gradient-to-b from-white/25 via-transparent to-black/15" />
                              </div>
                              {/* Left Liquid Glass Capsule */}
                              <div
                                className={`absolute inset-y-[1px] left-[3.4%] right-[17.9%] rounded-full backdrop-blur-xl backdrop-saturate-150 border border-white/35 shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_4px_14px_rgba(0,0,0,0.3)] overflow-hidden ${
                                  useCustomColors ? '' : 'bg-blue-600/35'
                                }`}
                                style={
                                  useCustomColors
                                    ? { backgroundColor: hexToRgba(newsHex, 0.36) }
                                    : undefined
                                }
                              >
                                <div className="absolute inset-0 bg-gradient-to-b from-white/25 via-transparent to-black/15" />
                              </div>
                            </>
                          ) : useCustomColors ? (
                            <>
                              {/* Right Custom Solid Capsule */}
                              <div
                                className="absolute inset-y-[1px] right-[3.4%] w-[13.8%] rounded-full border border-white/30 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_4px_12px_rgba(0,0,0,0.3)] overflow-hidden"
                                style={{
                                  background: `linear-gradient(180deg, ${adjustHexBrightness(
                                    newsHex,
                                    1.12
                                  )} 0%, ${newsHex} 55%, ${adjustHexBrightness(
                                    newsHex,
                                    0.72
                                  )} 100%)`,
                                }}
                              />
                              {/* Left Custom Solid Capsule */}
                              <div
                                className="absolute inset-y-[1px] left-[3.4%] right-[17.9%] rounded-full border border-white/30 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_4px_12px_rgba(0,0,0,0.3)] overflow-hidden"
                                style={{
                                  background: `linear-gradient(180deg, ${adjustHexBrightness(
                                    newsHex,
                                    1.08
                                  )} 0%, ${newsHex} 55%, ${adjustHexBrightness(
                                    newsHex,
                                    0.78
                                  )} 100%)`,
                                }}
                              />
                            </>
                          ) : (
                            <img
                              src="/assets/aistudio/________________92c7fc30.png"
                              alt=""
                              aria-hidden="true"
                              className="absolute left-0 top-1/2 -translate-y-1/2 w-full max-w-none pointer-events-none select-none"
                              style={{ height: '1067%' }}
                            />
                          )}
                          <div
                            className={`relative z-10 h-full w-full ${
                              useCustomColors ? '' : 'text-white'
                            }`}
                            style={customTextStyle}
                          >
                            {/* Right Capsule: Live Clock */}
                            <div
                              style={{ containerType: 'inline-size' }}
                              className="absolute inset-y-0 right-[3.4%] w-[13.8%] flex items-center justify-center px-1.5 overflow-hidden"
                            >
                              {clockConfig.enabled && clockConfig.showOnBroadcastScreen ? (
                                <RegionalClocks
                                  config={clockConfig}
                                  tickerDock
                                  scale={scaleRatio}
                                  textScale={textScaleRatio}
                                  fontFamily={screenText?.fontFamily}
                                  textColor={useCustomColors ? customTextHex : undefined}
                                />
                              ) : (
                                <span
                                  style={{ fontSize: `${tickerFontPx}px` }}
                                  className="font-bold truncate"
                                >
                                  {tickerConfig.newsBadgeText || 'شريط الأخبار'}
                                </span>
                              )}
                            </div>

                            {/* Left Capsule Safe Clip Zone + Animated Vertical "مباشر / بث تجريبي" Cell */}
                            <div
                              dir="rtl"
                              className="absolute inset-y-0 left-[5.6%] right-[19.4%] flex items-stretch overflow-hidden"
                            >
                              {verticalLiveTestBadge}
                              <div
                                dir="ltr"
                                className="ticker-clip ticker-container flex-1 min-w-0 h-full overflow-hidden flex items-center"
                              >
                                <div
                                  className="animate-ticker-rtl font-medium leading-tight"
                                  style={
                                    {
                                      '--ticker-duration': `${blueTickerLoop.durationSec}s`,
                                      fontSize: `${tickerFontPx}px`,
                                    } as React.CSSProperties
                                  }
                                >
                                  {[0, 1].map((copyIdx) => (
                                    <div
                                      key={copyIdx}
                                      dir="rtl"
                                      className="flex items-center gap-6 pe-6 min-w-[100cqw] shrink-0"
                                      aria-hidden={copyIdx === 1}
                                    >
                                      {blueTickerLoop.loopItems.map((item) => (
                                        <span
                                          key={`${copyIdx}-${item.key}`}
                                          className="inline-flex items-center gap-2.5 shrink-0"
                                        >
                                          {item.label && (
                                            <span className="font-bold text-amber-300">
                                              [{item.label}]
                                            </span>
                                          )}
                                          <span>{item.text}</span>
                                          <span
                                            className={`px-1.5 ${
                                              useCustomColors ? 'opacity-70' : 'text-blue-200/70'
                                            }`}
                                            aria-hidden="true"
                                          >
                                            ◆
                                          </span>
                                        </span>
                                      ))}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                );
              })()}
            </div>

            {/* Player Progress Bar */}
            <div className="h-1 bg-slate-800 w-full">
              <div
                className="h-full transition-all duration-300"
                style={{
                  width: `${progressPct}%`,
                  backgroundColor: identity.accentColor,
                }}
              />
            </div>

            {/* Broadcast Player Controls Toolbar */}
            <div className="bg-slate-900 text-slate-100 px-4 py-3 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800">
              {/* Playback & Volume Controls */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onPrevVideo}
                  className={`p-2 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors ${btnRadiusClass}`}
                  title="البرنامج السابق"
                  aria-label="البرنامج السابق"
                >
                  <SkipForward className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!isPlaying) {
                      handleEnableBroadcastAudio();
                    } else {
                      onTogglePlay();
                    }
                  }}
                  style={{ backgroundColor: identity.accentColor }}
                  className={`flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 ${btnRadiusClass}`}
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-4 h-4" />
                      <span>إيقاف مؤقت</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      <span>تشغيل البث</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onNextVideo}
                  className={`p-2 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors ${btnRadiusClass}`}
                  title="البرنامج التالي"
                  aria-label="البرنامج التالي"
                >
                  <SkipBack className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-1.5 pr-2 border-r border-slate-800">
                  <button
                    type="button"
                    onClick={handleToggleAudioMute}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${btnRadiusClass} ${
                      isMuted || audioNeedsGesture
                        ? 'bg-amber-600/20 text-amber-300 border-amber-500/60 hover:bg-amber-600/30'
                        : 'bg-emerald-600/20 text-emerald-300 border-emerald-500/50 hover:bg-emerald-600/30'
                    }`}
                    aria-label={
                      isMuted || audioNeedsGesture ? 'تشغيل صوت البث' : 'كتم صوت البث'
                    }
                  >
                    {isMuted || audioNeedsGesture ? (
                      <>
                        <VolumeX className="w-4 h-4" />
                        <span>تشغيل الصوت</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-4 h-4" />
                        <span>صوت البث</span>
                      </>
                    )}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setVolume(val);
                      if (val > 0 && (isMuted || audioNeedsGesture)) {
                        setIsMuted(false);
                        setAudioNeedsGesture(false);
                        const ctx = audioCtxRef.current;
                        if (ctx && ctx.state === 'suspended') {
                          ctx.resume().catch(() => {});
                        }
                      }
                    }}
                    className="hidden sm:block w-16 accent-amber-500 cursor-pointer"
                    aria-label="مستوى الصوت"
                  />
                </div>

                <span className="font-mono-tabular text-xs text-slate-400 pr-2 whitespace-nowrap">
                  {isLiveBroadcastSource
                    ? `${formatDuration(elapsedSec)} · بث حي`
                    : `${formatDuration(elapsedSec)} / ${formatDuration(currentVideo?.durationSec ?? 0)}`}
                </span>
              </div>

              {/* Studio Overlays, Quality, Auto-play, Share */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowStreamDrawer((v) => !v);
                    setShowTextEditor(false);
                    setShowTickerColorDrawer(false);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${btnRadiusClass} ${
                    showStreamDrawer
                      ? 'bg-sky-600 text-white border-sky-400'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-700'
                  }`}
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>روابط M3U8 / يوتيوب لايف</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenLogoModal}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors whitespace-nowrap shrink-0 ${btnRadiusClass}`}
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>إضافة شعار</span>
                </button>

                {channelKind === 'radio' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onEnableRadioLogoShowcase?.();
                        onOpenLogoModal();
                      }}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${btnRadiusClass} ${
                        radioCenterLogo && logoConfig.enabled
                          ? 'bg-sky-600/90 text-white border-sky-400'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-700'
                      }`}
                    >
                      <Radio className="w-3.5 h-3.5" />
                      <span>إضافة شعار البث الإذاعي</span>
                    </button>

                    <button
                      type="button"
                      onClick={onToggleRadioCenterLogo}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${btnRadiusClass} ${
                        radioCenterLogo
                          ? 'bg-slate-700 text-white border-slate-500'
                          : 'bg-slate-800/60 text-slate-300 border-slate-700 hover:text-white'
                      }`}
                    >
                      <span>{radioCenterLogo ? 'شعار وسط الإذاعة: ظاهر' : 'إظهار شعار وسط الإذاعة'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={onToggleRadioGrayBackground}
                      className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${btnRadiusClass} ${
                        radioGrayBackground
                          ? 'bg-slate-600 text-white border-slate-400'
                          : 'bg-slate-800/60 text-slate-300 border-slate-700 hover:text-white'
                      }`}
                    >
                      <span>خلفية رمادية</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setShowLogoDpad((v) => !v)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${btnRadiusClass} ${
                    showLogoDpad
                      ? 'bg-red-600/90 text-white border-red-400'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-100 border-slate-700'
                  }`}
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>تحريك الشعار</span>
                </button>

                {/* Quick "مباشر" / "بث تجريبي" Buttons, Box Toggle & Position Selector */}
                <div className="flex flex-wrap items-center gap-1 bg-slate-800/80 border border-slate-700 p-0.5 rounded-lg">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateScreenBadge({
                        ...screenBadge,
                        enabled: !(screenBadge.enabled && screenBadge.text === 'مباشر'),
                        text: 'مباشر',
                      })
                    }
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      screenBadge.enabled && screenBadge.text === 'مباشر'
                        ? 'bg-red-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    مباشر
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateScreenBadge({
                        ...screenBadge,
                        enabled: !(screenBadge.enabled && screenBadge.text === 'بث تجريبي'),
                        text: 'بث تجريبي',
                      })
                    }
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      screenBadge.enabled && screenBadge.text === 'بث تجريبي'
                        ? 'bg-amber-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    بث تجريبي
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateScreenBadge({
                        ...screenBadge,
                        showBox: !screenBadge.showBox,
                      })
                    }
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      !screenBadge.showBox
                        ? 'bg-slate-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {screenBadge.showBox ? 'إزالة المربع' : 'إظهار المربع'}
                  </button>
                  <select
                    value={screenBadge.position}
                    onChange={(e) =>
                      onUpdateScreenBadge({
                        ...screenBadge,
                        position: e.target.value as ScreenBadgePosition,
                      })
                    }
                    aria-label="موقع النص على الشاشة"
                    className="bg-slate-900 text-slate-200 text-[11px] px-2 py-1 rounded-md border border-slate-700 focus:outline-none"
                  >
                    <option value="beside-logo">موقع النص: جانب الشعار</option>
                    <option value="below-logo">موقع النص: أسفل الشعار</option>
                    <option value="top-left">موقع النص: أعلى اليسار</option>
                    <option value="bottom-right">موقع النص: أسفل اليمين</option>
                    <option value="bottom-left">موقع النص: أسفل اليسار</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setShowTextEditor((v) => !v);
                      setShowStreamDrawer(false);
                      setShowTickerColorDrawer(false);
                    }}
                    className={`flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      showTextEditor
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-900/80 text-slate-200 hover:bg-slate-700 hover:text-white'
                    }`}
                  >
                    <Pencil className="w-3 h-3" />
                    <span>تعديل النص</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onToggleBreakingTicker}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${btnRadiusClass} ${
                    tickerConfig.breakingEnabled
                      ? 'bg-red-950/80 text-white border-red-500/70'
                      : 'bg-slate-800/50 text-slate-400 border-slate-700 hover:text-white'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5 text-red-400" />
                  <span>الشريط الأحمر</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleTicker}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${btnRadiusClass} ${
                    tickerConfig.enabled
                      ? 'bg-blue-950/80 text-white border-blue-500/70'
                      : 'bg-slate-800/50 text-slate-400 border-slate-700 hover:text-white'
                  }`}
                >
                  <Newspaper className="w-3.5 h-3.5 text-blue-400" />
                  <span>الشريط الأزرق</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleScreenClock}
                  className={`hidden md:flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${btnRadiusClass} ${
                    clockConfig.showOnBroadcastScreen
                      ? 'bg-slate-800 text-white border-sky-500/50'
                      : 'bg-slate-800/50 text-slate-400 border-slate-700 hover:text-white'
                  }`}
                >
                  <span>الساعات على الشاشة</span>
                </button>

                {clockConfig.showOnBroadcastScreen && (
                  <select
                    value={clockConfig.tickerLayout ?? 'auto'}
                    onChange={(e) =>
                      onChangeClockLayout(e.target.value as ClockTickerLayout)
                    }
                    aria-label="نمط الساعة على الشريط"
                    className={`bg-slate-800/90 text-slate-200 text-[11px] px-2.5 py-1.5 border border-slate-700 focus:outline-none ${btnRadiusClass}`}
                  >
                    <option value="auto">نمط الساعة: تلقائي (أفقي عند 30%)</option>
                    <option value="inline">نمط الساعة: أفقي (عمان 02:00)</option>
                    <option value="stacked">نمط الساعة: عمودي (سطرين)</option>
                  </select>
                )}

                {/* Ticker Shape Style Switcher: Capsule vs Square */}
                <div className="flex items-center gap-1 bg-slate-800/80 border border-slate-700 p-0.5 rounded-lg">
                  <button
                    type="button"
                    onClick={() => onChangeTickerStyle('capsule')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      (tickerConfig.tickerStyle ?? 'capsule') === 'capsule'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    شريط دائري
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeTickerStyle('square')}
                    className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      tickerConfig.tickerStyle === 'square'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    شريط مربع
                  </button>
                </div>

                {/* Liquid Glass Button for News Ticker */}
                <button
                  type="button"
                  onClick={onToggleLiquidGlass}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border transition-all whitespace-nowrap shrink-0 ${btnRadiusClass} ${
                    tickerConfig.liquidGlass
                      ? 'bg-sky-500/25 text-white border-white/40 backdrop-blur-md shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)]'
                      : 'bg-slate-800/70 text-slate-300 border-slate-700 hover:text-white'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-sky-300" />
                  <span>Liquid Glass</span>
                </button>

                {/* Customize News Ticker Colors Button */}
                <button
                  type="button"
                  onClick={() => {
                    setShowTickerColorDrawer((v) => !v);
                    setShowTextEditor(false);
                    setShowStreamDrawer(false);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${btnRadiusClass} ${
                    showTickerColorDrawer || tickerConfig.useCustomColors
                      ? 'bg-slate-800 text-white border-amber-400/70'
                      : 'bg-slate-800/70 text-slate-300 border-slate-700 hover:text-white'
                  }`}
                >
                  <Palette className="w-3.5 h-3.5 text-amber-400" />
                  <span>لون الشريط</span>
                  {tickerConfig.useCustomColors && (
                    <span className="inline-flex items-center gap-0.5 mr-0.5" aria-hidden="true">
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/50"
                        style={{ backgroundColor: tickerConfig.breakingColor || '#b91c1c' }}
                      />
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/50"
                        style={{ backgroundColor: tickerConfig.newsColor || '#1d4ed8' }}
                      />
                    </span>
                  )}
                </button>

                {/* Blue Ticker Resize Slider */}
                <div
                  className={`flex items-center gap-2.5 px-3 py-1 bg-slate-800/90 border border-slate-700 ${btnRadiusClass}`}
                >
                  <span className="text-[11px] font-medium text-slate-200 whitespace-nowrap">
                    حجم الشريط
                  </span>
                  <div className="w-24 sm:w-28">
                    <BlueRangeSlider
                      value={tickerScale}
                      min={30}
                      max={145}
                      onChange={onChangeTickerScale}
                      ariaLabel="تكبير وتصغير الشريط الإخباري"
                    />
                  </div>
                  <span className="font-mono-tabular text-[11px] font-semibold text-blue-400 w-9 text-left">
                    {tickerScale}%
                  </span>
                </div>

                <button
                  type="button"
                  onClick={onToggleAutoAdvance}
                  className={`px-3 py-1.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${btnRadiusClass} ${
                    autoAdvance
                      ? 'bg-emerald-950/70 text-emerald-300 border-emerald-700/60'
                      : 'bg-slate-800/60 text-slate-400 border-slate-700'
                  }`}
                >
                  تشغيل تلقائي: {autoAdvance ? 'مفعّل' : 'متوقف'}
                </button>

                {/* Quality Selector */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowQualityMenu((v) => !v)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors whitespace-nowrap shrink-0 ${btnRadiusClass}`}
                  >
                    <Settings2 className="w-3.5 h-3.5" />
                    <span className="font-mono-tabular">{activeQualityMeta.label}</span>
                  </button>

                  {showQualityMenu && (
                    <div className="absolute bottom-full left-0 mb-2 w-56 bg-slate-900 border border-slate-700 rounded-lg shadow-xl py-1.5 z-30">
                      <div className="px-3 py-1.5 text-xs font-semibold text-slate-400 border-b border-slate-800">
                        دقة البث المباشر
                      </div>
                      {QUALITY_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            onChangeQuality(opt.value);
                            setShowQualityMenu(false);
                          }}
                          className={`w-full px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-800 transition-colors ${
                            quality === opt.value ? 'text-amber-400 font-semibold' : 'text-slate-200'
                          }`}
                        >
                          <span>{opt.label}</span>
                          <span className="font-mono-tabular text-slate-400">{opt.bitrate}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onSendSmartReminder}
                  className={`p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors ${btnRadiusClass}`}
                  title="إرسال تنبيه ذكي للمشاهدين"
                  aria-label="إرسال تنبيه ذكي للمشاهدين"
                >
                  <Bell className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onOpenShareModal}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors whitespace-nowrap shrink-0 ${btnRadiusClass}`}
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>مشاركة</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  className={`p-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors ${btnRadiusClass}`}
                  title={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
                  aria-label={isFullscreen ? 'إنهاء ملء الشاشة' : 'ملء الشاشة'}
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Quick Inline Text Editor Drawer */}
            {showTextEditor && (
              <div className="bg-slate-950/95 text-slate-100 px-4 py-3.5 border-t border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 p-0.5 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setTextEditorTab('badge')}
                      className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                        textEditorTab === 'badge'
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      نص الشاشة
                    </button>
                    <button
                      type="button"
                      onClick={() => setTextEditorTab('ticker')}
                      className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                        textEditorTab === 'ticker'
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      نصوص الشريط الإخباري
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowTextEditor(false)}
                    className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white bg-slate-900 border border-slate-800 rounded-md"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>إغلاق</span>
                  </button>
                </div>

                {textEditorTab === 'badge' ? (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                    <div className="flex-1 flex items-center gap-2">
                      <input
                        type="text"
                        value={screenBadge.text}
                        onChange={(e) =>
                          onUpdateScreenBadge({
                            ...screenBadge,
                            enabled: true,
                            text: e.target.value,
                          })
                        }
                        placeholder="اكتب النص المعروض على الشاشة (مثل: مباشر، بث تجريبي، إعادة)..."
                        className="flex-1 px-3 py-2 text-xs sm:text-sm bg-slate-900 text-white border border-slate-700 rounded-lg focus:outline-none focus:border-sky-500"
                      />
                      {screenBadge.text && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateScreenBadge({ ...screenBadge, text: '', enabled: false })
                          }
                          className="px-2.5 py-2 text-xs text-slate-300 hover:text-white bg-slate-900 border border-slate-700 rounded-lg"
                          title="مسح النص"
                        >
                          مسح
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateScreenBadge({ ...screenBadge, enabled: true, text: 'مباشر' })
                        }
                        className="px-2.5 py-1.5 text-xs font-semibold bg-red-600/20 text-red-300 border border-red-500/40 rounded-lg hover:bg-red-600/30"
                      >
                        مباشر
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateScreenBadge({ ...screenBadge, enabled: true, text: 'بث تجريبي' })
                        }
                        className="px-2.5 py-1.5 text-xs font-semibold bg-amber-600/20 text-amber-300 border border-amber-500/40 rounded-lg hover:bg-amber-600/30"
                      >
                        بث تجريبي
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateScreenBadge({ ...screenBadge, enabled: !screenBadge.enabled })
                        }
                        className={`px-2.5 py-1.5 text-xs font-semibold border rounded-lg ${
                          screenBadge.enabled
                            ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40'
                            : 'bg-slate-800 text-slate-400 border-slate-700'
                        }`}
                      >
                        {screenBadge.enabled ? 'ظاهر على الشاشة' : 'مخفي'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-red-400 mb-1">
                          عنوان الشريط الأحمر
                        </label>
                        <input
                          type="text"
                          value={tickerConfig.breakingBadgeText}
                          onChange={(e) =>
                            onUpdateTicker({
                              ...tickerConfig,
                              breakingBadgeText: e.target.value,
                            })
                          }
                          className="w-full px-3 py-1.5 text-xs bg-slate-900 text-white border border-slate-700 rounded-lg focus:outline-none focus:border-red-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-blue-400 mb-1">
                          عنوان الشريط الأزرق (عند إخفاء الساعة)
                        </label>
                        <input
                          type="text"
                          value={tickerConfig.newsBadgeText}
                          onChange={(e) =>
                            onUpdateTicker({
                              ...tickerConfig,
                              newsBadgeText: e.target.value,
                            })
                          }
                          className="w-full px-3 py-1.5 text-xs bg-slate-900 text-white border border-slate-700 rounded-lg focus:outline-none focus:border-blue-500"
                        />
                      </div>
                    </div>

                    <div className="max-h-36 overflow-y-auto divide-y divide-slate-800 border border-slate-800 rounded-lg px-2.5 bg-slate-900/60">
                      {tickerConfig.items.map((item) => {
                        const isEditing = editingTickerItemId === item.id;
                        return (
                          <div
                            key={item.id}
                            className="py-2 flex items-center justify-between gap-2 text-xs"
                          >
                            {isEditing ? (
                              <div className="flex-1 flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={editingTickerDraft}
                                  onChange={(e) => setEditingTickerDraft(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' && editingTickerDraft.trim()) {
                                      onUpdateTicker({
                                        ...tickerConfig,
                                        items: tickerConfig.items.map((t) =>
                                          t.id === item.id
                                            ? { ...t, text: editingTickerDraft.trim() }
                                            : t
                                        ),
                                      });
                                      setEditingTickerItemId(null);
                                    } else if (e.key === 'Escape') {
                                      setEditingTickerItemId(null);
                                    }
                                  }}
                                  className="flex-1 px-2.5 py-1 text-xs bg-slate-950 text-white border border-sky-500 rounded-md focus:outline-none"
                                  autoFocus
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!editingTickerDraft.trim()) return;
                                    onUpdateTicker({
                                      ...tickerConfig,
                                      items: tickerConfig.items.map((t) =>
                                        t.id === item.id
                                          ? { ...t, text: editingTickerDraft.trim() }
                                          : t
                                      ),
                                    });
                                    setEditingTickerItemId(null);
                                  }}
                                  className="p-1 bg-sky-600 text-white rounded-md hover:bg-sky-500"
                                  aria-label="حفظ التعديل"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingTickerItemId(null)}
                                  className="p-1 bg-slate-800 text-slate-300 rounded-md hover:text-white"
                                  aria-label="إلغاء"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <>
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  <span className="font-bold text-amber-400 shrink-0">
                                    [{item.label}]
                                  </span>
                                  <span className="truncate text-slate-200">{item.text}</span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingTickerItemId(item.id);
                                    setEditingTickerDraft(item.text);
                                  }}
                                  className="flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 text-sky-300 rounded-md shrink-0"
                                >
                                  <Pencil className="w-3 h-3" />
                                  <span>تعديل</span>
                                </button>
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Quick Inline M3U8 & YouTube Live Stream Launcher Drawer */}
            {showStreamDrawer && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setQuickStreamError('');
                  const trimmed = quickStreamUrl.trim();
                  if (!trimmed) {
                    setQuickStreamError('يرجى إدخال رابط البث أولاً.');
                    return;
                  }
                  if (quickStreamMode === 'youtube-live' && !extractYouTubeTarget(trimmed)) {
                    setQuickStreamError(
                      'رابط يوتيوب غير صالح. أدخل رابطاً مثل youtube.com/live/... أو watch?v=... أو youtu.be/...'
                    );
                    return;
                  }
                  const parsed = parseStreamUrl(trimmed, quickStreamMode);
                  if (!parsed) {
                    setQuickStreamError('تعذر قراءة رابط البث.');
                    return;
                  }
                  const defaultTitle =
                    parsed.sourceType === 'youtube-live'
                      ? 'بث مباشر — يوتيوب لايف'
                      : 'بث مباشر — رابط M3U8';
                  const created: VideoItem = {
                    id: `stream-${Date.now()}`,
                    title: quickStreamTitle.trim() || defaultTitle,
                    category: 'أخبار',
                    durationSec: 3600,
                    license: 'CC0 بدون حقوق',
                    sourceType: parsed.sourceType,
                    videoUrl: parsed.normalizedUrl,
                    isLiveStream: true,
                    thumbnailUrl:
                      parsed.suggestedThumbnailUrl ||
                      '/src/assets/images/broadcast_news_studio_1795718243110.jpg',
                    description:
                      parsed.sourceType === 'youtube-live'
                        ? 'بث يوتيوب لايف مباشر مدمج مع شعار القناة والشريط الإخباري والساعات.'
                        : 'بث تلفزيوني مباشر عبر رابط HLS (.m3u8) مع شعار القناة والشريط الإخباري.',
                    qualitiesAvailable: ['1080p', '720p', '480p', '360p'],
                    playsCount: 0,
                    completionRate: 100,
                    addedAt: new Date().toISOString().slice(0, 10),
                  };
                  onAddVideo(created);
                  setQuickStreamUrl('');
                  setQuickStreamTitle('');
                  setQuickStreamError('');
                  setShowStreamDrawer(false);
                }}
                className="bg-slate-950/95 text-slate-100 px-4 py-3.5 border-t border-slate-800 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 p-0.5 rounded-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setQuickStreamMode('hls-m3u8');
                        setQuickStreamError('');
                      }}
                      className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                        quickStreamMode === 'hls-m3u8'
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      رابط M3U8 (HLS)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQuickStreamMode('youtube-live');
                        setQuickStreamError('');
                      }}
                      className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                        quickStreamMode === 'youtube-live'
                          ? 'bg-red-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      يوتيوب لايف (YouTube Live)
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowStreamDrawer(false)}
                    className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white bg-slate-900 border border-slate-800 rounded-md"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>إغلاق</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <input
                    type="text"
                    value={quickStreamTitle}
                    onChange={(e) => setQuickStreamTitle(e.target.value)}
                    placeholder="اسم البث أو القناة (اختياري)..."
                    className="sm:col-span-4 px-3 py-2 text-xs bg-slate-900 text-white border border-slate-700 rounded-lg focus:outline-none focus:border-sky-500"
                  />
                  <input
                    type="url"
                    dir="ltr"
                    value={quickStreamUrl}
                    onChange={(e) => {
                      const val = e.target.value;
                      setQuickStreamUrl(val);
                      setQuickStreamError('');
                      if (extractYouTubeTarget(val)) {
                        setQuickStreamMode('youtube-live');
                      } else if (isM3u8Url(val)) {
                        setQuickStreamMode('hls-m3u8');
                      }
                    }}
                    placeholder={
                      quickStreamMode === 'hls-m3u8'
                        ? 'https://example.com/live/stream.m3u8'
                        : 'https://www.youtube.com/live/... أو watch?v=...'
                    }
                    className="sm:col-span-6 px-3 py-2 text-xs bg-slate-900 text-white border border-slate-700 rounded-lg focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="submit"
                    style={{ backgroundColor: identity.accentColor }}
                    className="sm:col-span-2 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white rounded-lg hover:opacity-90 whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>تشغيل البث</span>
                  </button>
                </div>

                {quickStreamError && (
                  <p className="text-xs font-semibold text-red-400">{quickStreamError}</p>
                )}
              </form>
            )}

            {/* Quick Inline News Ticker Color Customizer Drawer */}
            {showTickerColorDrawer && (
              <div className="bg-slate-950/95 text-slate-100 px-4 py-3.5 border-t border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Palette className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-bold">تخصيص ألوان الشريط الإخباري</span>
                  </div>

                  <div className="flex items-center gap-2">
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
                      className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-200 hover:text-white bg-slate-900 border border-slate-700 rounded-md"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>استعادة الافتراضي</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowTickerColorDrawer(false)}
                      className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white bg-slate-900 border border-slate-800 rounded-md"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>إغلاق</span>
                    </button>
                  </div>
                </div>

                {/* Color Pickers for Breaking Bar, General News Bar, and Text */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <label className="flex items-center justify-between gap-2 p-2.5 bg-slate-900 border border-slate-800 rounded-lg cursor-pointer hover:border-slate-700">
                    <div>
                      <div className="font-semibold text-slate-200">لون شريط العاجل</div>
                      <div className="font-mono-tabular text-[11px] text-slate-400">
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
                      className="w-9 h-7 rounded border border-slate-700 bg-transparent cursor-pointer"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-2 p-2.5 bg-slate-900 border border-slate-800 rounded-lg cursor-pointer hover:border-slate-700">
                    <div>
                      <div className="font-semibold text-slate-200">لون شريط الأخبار</div>
                      <div className="font-mono-tabular text-[11px] text-slate-400">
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
                      className="w-9 h-7 rounded border border-slate-700 bg-transparent cursor-pointer"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-2 p-2.5 bg-slate-900 border border-slate-800 rounded-lg cursor-pointer hover:border-slate-700">
                    <div>
                      <div className="font-semibold text-slate-200">لون النص والساعة</div>
                      <div className="font-mono-tabular text-[11px] text-slate-400">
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
                      className="w-9 h-7 rounded border border-slate-700 bg-transparent cursor-pointer"
                    />
                  </label>
                </div>

                {/* Preset Palettes */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-slate-400 ml-1">
                    قوالب ألوان جاهزة:
                  </span>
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
                        className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold border rounded-md transition-colors ${
                          isSelected
                            ? 'bg-slate-800 text-white border-amber-400'
                            : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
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
            )}
          </div>
        </div>

        {/* Live Queue & Program Guide Side Panel */}
        <aside
          className={`xl:col-span-3 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between ${radiusClass}`}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  قائمة البث التلقائي
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {videos.length} مواد جاهزة · عرض منظم متواصل
                </p>
              </div>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                مجاني CC0
              </span>
            </div>

            <div className="space-y-2.5 max-h-[420px] overflow-y-auto pl-1">
              {videos.map((vid, idx) => {
                const isCurrent = idx === currentVideoIndex;
                return (
                  <button
                    key={vid.id}
                    type="button"
                    onClick={() => onSelectVideo(idx)}
                    className={`w-full text-right p-2.5 border transition-colors flex items-start gap-3 ${btnRadiusClass} ${
                      isCurrent
                        ? 'bg-slate-100 dark:bg-slate-800/90 border-slate-400 dark:border-slate-600'
                        : 'bg-transparent border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="relative w-20 h-12 rounded-md overflow-hidden bg-slate-800 shrink-0">
                      <img
                        src={vid.thumbnailUrl}
                        alt={vid.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 mb-0.5">
                        <span
                          className="font-semibold"
                          style={isCurrent ? { color: identity.accentColor } : undefined}
                        >
                          {isCurrent ? 'يعرض الآن' : `فقرة ${idx + 1}`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">
                          {vid.sourceType === 'hls-m3u8'
                            ? 'بث M3U8'
                            : vid.sourceType === 'youtube-live'
                            ? 'يوتيوب لايف'
                            : formatDuration(vid.durationSec)}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 line-clamp-2 leading-relaxed">
                        {vid.title}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Up Next Summary */}
          {nextVideo && (
            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">التالي تلقائياً</div>
              <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                {nextVideo.title}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Current Program Details & Regional Clocks Strip */}
      <div
        className={`border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${radiusClass}`}
      >
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-red-600 dark:text-red-400">
              {isPlaying ? 'بث مباشر' : 'متوقف مؤقتاً'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              {viewerCount.toLocaleString('en-US')} مشاهد
            </span>
            <span aria-hidden="true">·</span>
            <span>{currentVideo?.category}</span>
            <span aria-hidden="true">·</span>
            <span>ترخيص {currentVideo?.license}</span>
            <span aria-hidden="true">·</span>
            <span>جودة البث: {activeQualityMeta.label}</span>
          </div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
            {identity.interfaceTitle} — {currentVideo?.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-3xl leading-relaxed">
            {currentVideo?.description}
          </p>
        </div>

        <div className="border-t lg:border-t-0 lg:border-r border-slate-200 dark:border-slate-800 pt-3 lg:pt-0 lg:pr-6 shrink-0">
          <div className="text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            التوقيت المباشر في العواصم العربية
          </div>
          <RegionalClocks config={clockConfig} />
        </div>
      </div>
    </section>
  );
}
