import React, { useRef, useState } from 'react';
import { Bookmark, Film, Play } from 'lucide-react';
import { PromptCardItem } from '../types/mekyo';
import { useRouter } from '../context/RouterContext';

interface PromptCardProps {
  prompt: PromptCardItem;
  onToggleFavorite?: (promptId: number, e: React.MouseEvent) => void;
  freeLabel?: string;
  proLabel?: string;
}

export function PromptCard({
  prompt,
  onToggleFavorite,
  freeLabel = 'Free',
  proLabel = 'Pro',
}: PromptCardProps) {
  const { navigate } = useRouter();
  const [imgError, setImgError] = useState(false);
  const [hovered, setHovered] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const handleMouseEnter = () => {
    setHovered(true);
    if (
      videoRef.current &&
      prompt.demoVideoUrl &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      window.innerWidth >= 768
    ) {
      videoRef.current.play().catch(() => {});
    }
  };

  const handleMouseLeave = () => {
    setHovered(false);
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  };

  return (
    <article
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className="group flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
    >
      {/* Media-first visual container (72%+ of visual footprint) */}
      <div
        role="link"
        tabIndex={0}
        onClick={() => navigate(`/prompt/${prompt.slug}`)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            navigate(`/prompt/${prompt.slug}`);
          }
        }}
        className="relative aspect-[4/3] w-full overflow-hidden border border-white/[0.08] bg-[#121215] cursor-pointer"
      >
        {!imgError ? (
          <img
            src={prompt.coverImageUrl}
            alt={prompt.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className={`h-full w-full object-cover transition-transform duration-500 ease-out ${
              hovered ? 'scale-[1.03]' : 'scale-100'
            }`}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#16161A] p-6 text-center">
            <Film className="h-6 w-6 text-[#67676E]" aria-hidden="true" />
            <span className="text-xs font-medium text-[#9A9A9E] line-clamp-2">
              {prompt.title}
            </span>
          </div>
        )}

        {/* Optional muted hover video preview on desktop */}
        {prompt.demoVideoUrl && (
          <video
            ref={videoRef}
            src={prompt.demoVideoUrl}
            poster={prompt.demoPosterUrl}
            muted
            loop
            playsInline
            preload="none"
            className={`pointer-events-none absolute inset-0 hidden h-full w-full object-cover transition-opacity duration-300 md:block ${
              hovered ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        {/* Measured subtle scrim at bottom for contrast */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

        {/* Demonstration play indicator */}
        {prompt.hasDemoVideo && (
          <div
            className="pointer-events-none absolute bottom-3 left-3 inline-flex items-center gap-1.5 bg-black/70 px-2.5 py-1 text-[11px] font-medium text-[#F5F4F0] backdrop-blur-sm"
            aria-hidden="true"
          >
            <Play className="h-3 w-3 fill-current" />
            <span>Demo</span>
          </div>
        )}

        {/* Save favorite action */}
        {onToggleFavorite && (
          <button
            type="button"
            onClick={(e) => onToggleFavorite(prompt.id, e)}
            aria-label={prompt.isFavorited ? 'Remove from favorites' : 'Save to favorites'}
            className={`absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center bg-black/65 backdrop-blur-sm transition-colors cursor-pointer ${
              prompt.isFavorited
                ? 'text-[#C8F135]'
                : 'text-[#F5F4F0]/80 hover:text-[#F5F4F0]'
            }`}
          >
            <Bookmark
              className={`h-4 w-4 ${prompt.isFavorited ? 'fill-current' : ''}`}
            />
          </button>
        )}
      </div>

      {/* Editorial text block — strictly zero pill enclosures */}
      <div className="pt-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-[#9A9A9E] min-w-0 truncate">
            <span className="truncate">{prompt.categoryName}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{prompt.supportedModel}</span>
          </div>
          <span
            className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
              prompt.accessType === 'pro' ? 'text-[#C8F135]' : 'text-[#F5F4F0]'
            }`}
          >
            {prompt.accessType === 'pro' ? proLabel : freeLabel}
          </span>
        </div>

        <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug text-[#F5F4F0]">
          <button
            type="button"
            onClick={() => navigate(`/prompt/${prompt.slug}`)}
            className="text-left transition-colors group-hover:text-white hover:underline underline-offset-4 cursor-pointer"
          >
            {prompt.title}
          </button>
        </h3>
      </div>
    </article>
  );
}
