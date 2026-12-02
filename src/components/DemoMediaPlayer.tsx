import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Maximize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { PromptMediaItem } from '../types/mekyo';

interface DemoMediaPlayerProps {
  title: string;
  coverImageUrl: string;
  media: PromptMediaItem[];
}

export function DemoMediaPlayer({
  title,
  coverImageUrl,
  media,
}: DemoMediaPlayerProps) {
  const demoVideo = media.find((m) => m.mediaType === 'demo_video') || null;
  const galleryItems: PromptMediaItem[] =
    media.length > 0
      ? media
      : [
          {
            mediaType: 'example_image',
            mediaUrl: coverImageUrl,
            caption: `${title} — Primary output`,
            sortOrder: 0,
          },
        ];

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [videoError, setVideoError] = useState(false);
  const [imgFailed, setImgFailed] = useState<Record<number, boolean>>({});
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);

  const activeItem = galleryItems[activeIndex] || galleryItems[0];
  const isVideoItem =
    (activeItem.mediaType === 'demo_video' || activeItem.mediaType === 'example_video') &&
    !videoError;

  // Reset playback state when switching gallery items
  useEffect(() => {
    setIsPlaying(false);
    setProgress(0);
    setVideoError(false);
  }, [activeIndex]);

  // Storyboard reel timer for image-based cinema previews when user presses Play
  useEffect(() => {
    if (isVideoItem || !isPlaying || galleryItems.length <= 1) return;
    const interval = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % galleryItems.length);
    }, 4500);
    return () => window.clearInterval(interval);
  }, [isVideoItem, isPlaying, galleryItems.length]);

  // Keyboard navigation in fullscreen lightbox
  useEffect(() => {
    if (!lightboxOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev + 1) % galleryItems.length);
      }
      if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev - 1 + galleryItems.length) % galleryItems.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxOpen, galleryItems.length]);

  const togglePlay = () => {
    if (isVideoItem && videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    } else {
      setIsPlaying((prev) => !prev);
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
    }
    setIsMuted((prev) => !prev);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setProgress(val);
    if (videoRef.current && videoRef.current.duration) {
      videoRef.current.currentTime = (val / 100) * videoRef.current.duration;
    }
  };

  return (
    <div className="space-y-4">
      {/* Primary Demonstration Viewport */}
      <div className="relative aspect-[16/10] w-full overflow-hidden border border-white/[0.08] bg-[#121215]">
        {isVideoItem ? (
          <video
            ref={videoRef}
            src={activeItem.mediaUrl}
            poster={activeItem.posterUrl || coverImageUrl}
            muted={isMuted}
            playsInline
            preload="metadata"
            onTimeUpdate={() => {
              if (videoRef.current && videoRef.current.duration) {
                setProgress(
                  (videoRef.current.currentTime / videoRef.current.duration) * 100
                );
              }
            }}
            onEnded={() => setIsPlaying(false)}
            onError={() => setVideoError(true)}
            className="h-full w-full object-cover"
          />
        ) : !imgFailed[activeIndex] ? (
          <img
            src={activeItem.mediaUrl || coverImageUrl}
            alt={activeItem.caption || title}
            referrerPolicy="no-referrer"
            onError={() =>
              setImgFailed((prev) => ({ ...prev, [activeIndex]: true }))
            }
            className={`h-full w-full object-cover transition-transform duration-700 ${
              isPlaying ? 'animate-cinema-pan' : ''
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#151519] p-8 text-center">
            <Film className="h-8 w-8 text-[#67676E]" aria-hidden="true" />
            <p className="text-sm text-[#9A9A9E]">
              Media preview unavailable. Inspect the example outputs below.
            </p>
          </div>
        )}

        {/* Measured bottom scrim for accessible player controls */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />

        {/* Center play affordance when paused */}
        {!isPlaying && (
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isVideoItem ? 'Play demonstration video' : 'Play cinema preview reel'}
            className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/70 text-[#F5F4F0] backdrop-blur-sm transition-transform hover:scale-105 hover:border-[#C8F135] hover:text-[#C8F135] cursor-pointer"
          >
            <Play className="h-6 w-6 translate-x-0.5 fill-current" />
          </button>
        )}

        {/* Accessible control bar */}
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 px-4 pb-3.5 pt-2 sm:px-5">
          {isVideoItem && (
            <input
              type="range"
              min={0}
              max={100}
              value={progress}
              onChange={handleSeek}
              aria-label="Video playback progress"
              className="h-1 w-full cursor-pointer accent-[#C8F135]"
            />
          )}

          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause preview' : 'Play preview'}
                className="inline-flex h-8 w-8 items-center justify-center text-[#F5F4F0] hover:text-[#C8F135] transition-colors shrink-0 cursor-pointer"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="h-4 w-4 fill-current" />
                )}
              </button>

              {isVideoItem && (
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? 'Unmute video' : 'Mute video'}
                  className="inline-flex h-8 w-8 items-center justify-center text-[#F5F4F0] hover:text-[#C8F135] transition-colors shrink-0 cursor-pointer"
                >
                  {isMuted ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
              )}

              <p className="truncate text-xs text-[#F5F4F0]/90">
                {activeItem.caption ||
                  (demoVideo ? 'Demonstration video' : 'Output preview frame')}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono text-[11px] tabular-nums text-[#9A9A9E]">
                {String(activeIndex + 1).padStart(2, '0')} /{' '}
                {String(galleryItems.length).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label="Open fullscreen media view"
                className="inline-flex h-8 w-8 items-center justify-center text-[#F5F4F0] hover:text-[#C8F135] transition-colors cursor-pointer"
              >
                <Maximize2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Example Output Gallery Strip */}
      {galleryItems.length > 1 && (
        <div
          className="grid grid-cols-3 gap-3 sm:grid-cols-4"
          role="region"
          aria-label="Example output gallery"
        >
          {galleryItems.map((item, idx) => {
            const thumbSrc =
              item.mediaType === 'example_image'
                ? item.mediaUrl
                : item.posterUrl || coverImageUrl;
            const selected = idx === activeIndex;
            return (
              <button
                key={`${item.mediaUrl}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`group relative aspect-[4/3] overflow-hidden border transition-all cursor-pointer ${
                  selected
                    ? 'border-[#C8F135] opacity-100'
                    : 'border-white/[0.08] opacity-65 hover:opacity-100'
                }`}
                aria-label={`Inspect output ${idx + 1}: ${item.caption || title}`}
              >
                <img
                  src={thumbSrc}
                  alt={item.caption || `Example output ${idx + 1}`}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                {(item.mediaType === 'demo_video' ||
                  item.mediaType === 'example_video') && (
                  <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 bg-black/75 px-1.5 py-0.5 text-[10px] font-medium text-[#F5F4F0]">
                    <Play className="h-2.5 w-2.5 fill-current" />
                    Video
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Fullscreen Lightbox Modal */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Fullscreen media viewer"
          className="fixed inset-0 z-50 flex flex-col bg-black/95 p-4 sm:p-8"
        >
          <div className="flex items-center justify-between pb-4">
            <div className="min-w-0">
              <p className="truncate font-display text-base font-semibold text-[#F5F4F0]">
                {title}
              </p>
              <p className="truncate text-xs text-[#9A9A9E]">
                {activeItem.caption || `Output ${activeIndex + 1} of ${galleryItems.length}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close fullscreen view"
              className="inline-flex h-10 w-10 items-center justify-center border border-white/[0.15] text-[#F5F4F0] hover:border-[#C8F135] hover:text-[#C8F135] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative flex flex-1 items-center justify-center overflow-hidden">
            {isVideoItem ? (
              <video
                src={activeItem.mediaUrl}
                poster={activeItem.posterUrl || coverImageUrl}
                controls
                playsInline
                className="max-h-full max-w-full object-contain"
              />
            ) : (
              <img
                src={activeItem.mediaUrl || coverImageUrl}
                alt={activeItem.caption || title}
                referrerPolicy="no-referrer"
                className="max-h-full max-w-full object-contain"
              />
            )}

            {galleryItems.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex(
                      (prev) => (prev - 1 + galleryItems.length) % galleryItems.length
                    )
                  }
                  aria-label="Previous output"
                  className="absolute left-2 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center border border-white/15 bg-black/70 text-[#F5F4F0] hover:border-[#C8F135] cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((prev) => (prev + 1) % galleryItems.length)
                  }
                  aria-label="Next output"
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center border border-white/15 bg-black/70 text-[#F5F4F0] hover:border-[#C8F135] cursor-pointer"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
