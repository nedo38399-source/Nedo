import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Heart,
  MessageCircle,
  Pause,
  Play,
  Share2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { incrementPostShare, togglePostLike } from '../services/vybeData';
import type { Post } from '../types/vybe';
import { sanitizeExternalUrl } from '../utils/imageCompressor';
import { UserAvatar } from './MediaImage';

interface ShortVideosViewProps {
  posts: Post[];
  onOpenProfile: (uid: string) => void;
  onOpenCreateVideo: () => void;
}

export const ShortVideosView: React.FC<ShortVideosViewProps> = ({
  posts,
  onOpenProfile,
  onOpenCreateVideo,
}) => {
  const { profile } = useAuth();
  const { t } = useLanguage();
  const videos = useMemo(
    () => posts.filter((p) => p.type === 'video' && p.mediaUrls && p.mediaUrls.length > 0),
    [posts]
  );

  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  if (videos.length === 0) {
    return (
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1426] p-12 text-center space-y-4">
        <p className="text-sm text-slate-600 dark:text-slate-300">{t('noVideosYet')}</p>
        <button
          type="button"
          onClick={onOpenCreateVideo}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 text-white text-xs font-semibold min-h-[44px]"
        >
          {t('createPost')}
        </button>
      </div>
    );
  }

  const current = videos[Math.min(index, videos.length - 1)];

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
      setPlaying(true);
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  const handleLike = async () => {
    if (!profile) return;
    const isLiked = likedIds.includes(current.id);
    setLikedIds((prev) =>
      isLiked ? prev.filter((id) => id !== current.id) : [...prev, current.id]
    );
    await togglePostLike(current, profile, isLiked).catch(() => {});
  };

  return (
    <div className="max-w-md mx-auto">
      <div className="relative rounded-3xl overflow-hidden bg-slate-950 border border-slate-800 aspect-[9/16] max-h-[78vh] w-full flex items-center justify-center">
        <video
          ref={videoRef}
          key={current.id}
          src={sanitizeExternalUrl(current.mediaUrls?.[0])}
          autoPlay
          loop
          muted={muted}
          playsInline
          onClick={togglePlay}
          className="w-full h-full object-cover cursor-pointer"
        />

        {/* Scrim */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />

        {/* Top controls */}
        <div className="absolute top-4 inset-x-4 flex items-center justify-between">
          <span className="text-xs font-semibold text-white/90">
            {t('shortVideosTitle')} · {index + 1}/{videos.length}
          </span>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? t('unmute') : t('mute')}
            className="w-10 h-10 rounded-full bg-black/50 text-white flex items-center justify-center backdrop-blur-sm"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>

        {/* Center play toggle indicator */}
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? t('pause') : t('play')}
          className="absolute w-14 h-14 rounded-full bg-black/40 text-white flex items-center justify-center opacity-80 hover:opacity-100 transition-opacity"
        >
          {playing ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" />}
        </button>

        {/* Bottom metadata + right action stack */}
        <div className="absolute bottom-4 inset-x-4 flex items-end justify-between gap-4">
          <div className="min-w-0 flex-1 text-white space-y-2">
            <button
              type="button"
              onClick={() => onOpenProfile(current.authorId)}
              className="flex items-center gap-2.5 text-start"
            >
              <UserAvatar
                src={current.authorPhoto}
                name={current.authorName}
                sizeClass="w-9 h-9"
              />
              <div>
                <p className="text-sm font-bold leading-tight">{current.authorName}</p>
                <p className="text-xs text-white/75">@{current.authorUsername}</p>
              </div>
            </button>
            <p className="text-xs text-white/90 line-clamp-3">{current.content}</p>
          </div>

          <div className="flex flex-col items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleLike}
              className="w-11 h-11 rounded-full bg-black/50 text-white flex flex-col items-center justify-center backdrop-blur-sm"
            >
              <Heart
                className={`w-5 h-5 ${
                  likedIds.includes(current.id) ? 'fill-rose-500 text-rose-500' : ''
                }`}
              />
            </button>
            <span className="text-[11px] font-medium text-white tabular-nums">
              {current.likesCount}
            </span>

            <button
              type="button"
              onClick={() => onOpenProfile(current.authorId)}
              className="w-11 h-11 rounded-full bg-black/50 text-white flex items-center justify-center backdrop-blur-sm"
            >
              <MessageCircle className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => incrementPostShare(current.id)}
              className="w-11 h-11 rounded-full bg-black/50 text-white flex items-center justify-center backdrop-blur-sm"
            >
              <Share2 className="w-5 h-5" />
            </button>

            <div className="flex flex-col gap-1 pt-1">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => setIndex((i) => Math.max(0, i - 1))}
                aria-label="Previous video"
                className="w-10 h-10 rounded-full bg-white/15 text-white disabled:opacity-30 flex items-center justify-center"
              >
                <ChevronUp className="w-5 h-5" />
              </button>
              <button
                type="button"
                disabled={index >= videos.length - 1}
                onClick={() => setIndex((i) => Math.min(videos.length - 1, i + 1))}
                aria-label="Next video"
                className="w-10 h-10 rounded-full bg-white/15 text-white disabled:opacity-30 flex items-center justify-center"
              >
                <ChevronDown className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
