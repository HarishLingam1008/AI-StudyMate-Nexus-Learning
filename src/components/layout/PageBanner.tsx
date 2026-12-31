import React, { useState } from 'react';
import {
  LazyCinematicStage,
  type CinematicSceneType,
  type StudioAccentTone,
} from '../three/LazyCinematicStage';

export type BannerImageKey =
  | 'dashboard'
  | 'tutor'
  | 'planner'
  | 'library'
  | 'quiz'
  | 'community'
  | 'evaluator'
  | 'image'
  | 'mindmap'
  | 'audio'
  | 'youtube'
  | 'analytics';

export type BannerAccentKey =
  | 'emerald'
  | 'vermilion'
  | 'amber'
  | 'teal'
  | 'forest'
  | 'crimson';

const BANNER_IMAGES: Record<BannerImageKey, string> = {
  dashboard: '/src/assets/images/banner_dashboard_library_1798642079505.jpg',
  tutor: '/src/assets/images/banner_tutor_study_1798642080758.jpg',
  planner: '/src/assets/images/banner_planner_desk_1798642082120.jpg',
  library: '/src/assets/images/banner_library_archive_1798642082698.jpg',
  quiz: '/src/assets/images/banner_quiz_focus_1798642083428.jpg',
  community: '/src/assets/images/banner_community_campus_1798642082675.jpg',
  evaluator: '/src/assets/images/studio_evaluator_grading_1798642843164.jpg',
  image: '/src/assets/images/studio_image_optics_1798642843696.jpg',
  mindmap: '/src/assets/images/studio_mindmap_board_1798642844292.jpg',
  audio: '/src/assets/images/studio_audio_podcast_1798642844254.jpg',
  youtube: '/src/assets/images/studio_video_lecture_1798642845127.jpg',
  analytics: '/src/assets/images/studio_analytics_journal_1798642845533.jpg',
};

const ACCENT_GRADIENTS: Record<BannerAccentKey, string> = {
  emerald: 'from-[#062116]/92 via-[#0D442B]/78 to-[#072417]/38',
  forest: 'from-[#081E14]/94 via-[#0E4029]/78 to-[#124B30]/34',
  teal: 'from-[#072120]/92 via-[#0D483C]/76 to-[#0C362C]/34',
  vermilion: 'from-[#1C1210]/92 via-[#0D3C27]/76 to-[#742018]/40',
  crimson: 'from-[#210F0D]/92 via-[#113926]/76 to-[#6A1D16]/42',
  amber: 'from-[#171810]/92 via-[#10402A]/76 to-[#694A16]/36',
};

const ACCENT_LINE: Record<BannerAccentKey, string> = {
  emerald: 'bg-[#6EE7B7]/85',
  forest: 'bg-[#86EFAC]/85',
  teal: 'bg-[#5EEAD4]/85',
  vermilion: 'bg-[#FF9185]/90',
  crimson: 'bg-[#FFA39B]/90',
  amber: 'bg-[#F5C563]/90',
};

const ACCENT_EYE: Record<BannerAccentKey, string> = {
  emerald: 'text-[#C6F6DC]',
  forest: 'text-[#D0F8E2]',
  teal: 'text-[#C2F5EC]',
  vermilion: 'text-[#FFD7D2]',
  crimson: 'text-[#FFDDD9]',
  amber: 'text-[#FDEAB5]',
};

const ICON_SURFACE: Record<BannerAccentKey, string> = {
  emerald: 'border-[#6EE7B7]/30 bg-[#0F5132]/45 text-[#E8F8F0]',
  forest: 'border-[#86EFAC]/30 bg-[#0F432B]/45 text-[#ECFDF5]',
  teal: 'border-[#5EEAD4]/30 bg-[#0E4A3E]/45 text-[#E6FFFA]',
  vermilion: 'border-[#FF9185]/35 bg-[#7A2018]/42 text-[#FFF1EF]',
  crimson: 'border-[#FFA39B]/35 bg-[#691D16]/45 text-[#FFF2F0]',
  amber: 'border-[#F5C563]/35 bg-[#6B4D18]/42 text-[#FFFBEB]',
};

function mapBannerAccentToStudio(accent: BannerAccentKey): StudioAccentTone {
  if (accent === 'vermilion' || accent === 'crimson') return 'vermilion';
  if (accent === 'amber') return 'brass';
  return 'emerald';
}

interface PageBannerProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  image: BannerImageKey;
  accent?: BannerAccentKey;
  icon?: React.ComponentType<{ className?: string }>;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  objectPosition?: string;
  compact?: boolean;
  stageScene?: CinematicSceneType;
  stageAccent?: StudioAccentTone;
}

export const PageBanner: React.FC<PageBannerProps> = ({
  eyebrow,
  title,
  subtitle,
  image,
  accent = 'emerald',
  icon: Icon,
  actions,
  children,
  objectPosition = 'center center',
  compact = false,
  stageScene,
  stageAccent,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const resolvedStageAccent = stageAccent ?? mapBannerAccentToStudio(accent);

  return (
    <section
      className={`page-banner-3d group relative overflow-hidden rounded-3xl ${
        compact ? 'px-5 py-5 sm:px-7 sm:py-6' : 'px-6 py-7 sm:px-8 sm:py-8'
      }`}
    >
      {/* Realistic editorial study background photograph */}
      {!imgFailed && (
        <img
          src={BANNER_IMAGES[image]}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          style={{ objectPosition }}
          className="page-banner-img pointer-events-none absolute inset-0 h-full w-full object-cover select-none"
        />
      )}

      {/* Measured high-contrast editorial scrim unique per feature */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-gradient-to-r ${ACCENT_GRADIENTS[accent]}`}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-white/5"
      />

      {/* Subtle architectural highlight sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_75%_at_95%_0%,rgba(255,255,255,0.16),transparent_62%)]"
      />
      <div aria-hidden="true" className="banner-light-sheen" />

      {/* Refined inner hairline frame for editorial print quality */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2.5 rounded-[20px] border border-white/10"
      />

      <div className="relative z-10">
        {stageScene ? (
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex items-start gap-4 min-w-0">
                {Icon && (
                  <div
                    className={`hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl border shadow-lg backdrop-blur-md transition-transform duration-300 group-hover:-translate-y-0.5 sm:flex ${ICON_SURFACE[accent]}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className={`inline-flex items-center gap-2.5 text-xs font-semibold tracking-wide ${ACCENT_EYE[accent]}`}>
                    <span aria-hidden="true" className={`h-px w-6 rounded-full ${ACCENT_LINE[accent]}`} />
                    <span>{eyebrow}</span>
                  </div>
                  <h1
                    className="mt-2 font-display text-2xl font-bold tracking-[-0.025em] text-[#FCFBF7] drop-shadow-sm sm:text-[2rem] sm:leading-[1.12]"
                    style={{ textWrap: 'balance' }}
                  >
                    {title}
                  </h1>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#EDF4F0]/90">
                    {subtitle}
                  </p>
                </div>
              </div>
              {actions && (
                <div className="mt-4 flex flex-wrap items-center gap-2.5 sm:pl-16">
                  {actions}
                </div>
              )}
            </div>

            {/* Isolated cinematic 3D object introduction (no backdrop-filter overlay) */}
            <div className="hidden md:block h-[156px] w-[206px] lg:h-[172px] lg:w-[240px] shrink-0">
              <LazyCinematicStage
                scene={stageScene}
                accent={resolvedStageAccent}
                interactive={true}
                className="h-full w-full"
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex items-start gap-4 min-w-0">
              {Icon && (
                <div
                  className={`hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl border shadow-lg backdrop-blur-md transition-transform duration-300 group-hover:-translate-y-0.5 sm:flex ${ICON_SURFACE[accent]}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              )}
              <div className="min-w-0">
                <div className={`inline-flex items-center gap-2.5 text-xs font-semibold tracking-wide ${ACCENT_EYE[accent]}`}>
                  <span aria-hidden="true" className={`h-px w-6 rounded-full ${ACCENT_LINE[accent]}`} />
                  <span>{eyebrow}</span>
                </div>
                <h1
                  className="mt-2 font-display text-2xl font-bold tracking-[-0.025em] text-[#FCFBF7] drop-shadow-sm sm:text-[2rem] sm:leading-[1.12]"
                  style={{ textWrap: 'balance' }}
                >
                  {title}
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#EDF4F0]/90">
                  {subtitle}
                </p>
              </div>
            </div>

            {actions && (
              <div className="flex flex-wrap items-center gap-2.5 shrink-0 lg:justify-end">
                {actions}
              </div>
            )}
          </div>
        )}

        {children}
      </div>
    </section>
  );
};
