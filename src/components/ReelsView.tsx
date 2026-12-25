import { useState } from 'react';
import {
  Bookmark,
  Film,
  Heart,
  MessageCircle,
  Music2,
  Send,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { formatCompactCount, type Post, type UserProfile } from '../types/ninu';
import { SafeImage } from './SafeImage';

interface ReelsViewProps {
  reels: Post[];
  currentUser: UserProfile;
  likedPostIds: Set<string>;
  savedPostIds: Set<string>;
  followingIds: Set<string>;
  onToggleLike: (post: Post) => void;
  onToggleSave: (post: Post) => void;
  onOpenComments: (post: Post) => void;
  onShare: (post: Post) => void;
  onOpenProfile: (uid: string) => void;
  onToggleFollow: (uid: string) => void;
  onOpenCreateReel: () => void;
}

export function ReelsView({
  reels,
  currentUser,
  likedPostIds,
  savedPostIds,
  followingIds,
  onToggleLike,
  onToggleSave,
  onOpenComments,
  onShare,
  onOpenProfile,
  onToggleFollow,
  onOpenCreateReel,
}: ReelsViewProps) {
  const [muted, setMuted] = useState(true);

  if (reels.length === 0) {
    return (
      <div className="max-w-lg mx-auto py-20 px-6 text-center">
        <div className="w-16 h-16 rounded-3xl bg-[#FDF0F5] dark:bg-[#331A26] text-[#E83E79] flex items-center justify-center mx-auto mb-5">
          <Film className="w-8 h-8" />
        </div>
        <h2 className="font-display text-2xl font-bold text-[#24161D] dark:text-[#FDF2F6] mb-2">
          No reels yet
        </h2>
        <p className="text-sm text-[#6B515C] dark:text-[#CFAEB9] mb-6">
          Upload a short vertical video or stylized photo reel to kick off the NINU Reels feed.
        </p>
        <button
          onClick={onOpenCreateReel}
          className="px-6 py-3 rounded-2xl bg-[#E83E79] hover:bg-[#C92862] text-white text-sm font-semibold cursor-pointer min-h-[44px]"
        >
          Create a Reel
        </button>
      </div>
    );
  }

  return (
    <div className="w-full h-[calc(100dvh-110px)] md:h-[calc(100dvh-2rem)] md:my-4 flex justify-center">
      <div className="w-full max-w-[430px] h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar sm:rounded-3xl bg-black">
        {reels.map((reel) => {
          const isLiked = likedPostIds.has(reel.id);
          const isSaved = savedPostIds.has(reel.id);
          const isOwn = reel.authorUid === currentUser.uid;
          const isFollowing = followingIds.has(reel.authorUid);

          return (
            <section
              key={reel.id}
              className="relative w-full h-full snap-start snap-always overflow-hidden bg-[#140D11]"
            >
              {reel.mediaType === 'video' ? (
                <video
                  src={reel.mediaUrl}
                  autoPlay
                  loop
                  muted={muted}
                  playsInline
                  onClick={() => setMuted((m) => !m)}
                  className="w-full h-full object-cover cursor-pointer"
                />
              ) : (
                <SafeImage
                  src={reel.mediaUrl}
                  alt={reel.caption || reel.category}
                  className="w-full h-full object-cover animate-ken-burns"
                />
              )}

              {/* Contrast Scrim */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/30 pointer-events-none" />

              {/* Top Audio Mute Toggle */}
              <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
                {reel.mediaType === 'video' && (
                  <button
                    onClick={() => setMuted((m) => !m)}
                    aria-label={muted ? 'Unmute video' : 'Mute video'}
                    className="w-10 h-10 rounded-full bg-black/45 backdrop-blur-md text-white flex items-center justify-center cursor-pointer"
                  >
                    {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                  </button>
                )}
              </div>

              {/* Right Thumb-Zone Action Stack */}
              <div className="absolute right-3 bottom-6 z-10 flex flex-col items-center gap-4 text-white">
                <button
                  onClick={() => onToggleLike(reel)}
                  aria-label="Like reel"
                  className="flex flex-col items-center gap-1 min-w-[48px] cursor-pointer"
                >
                  <span className="w-11 h-11 rounded-full bg-black/30 backdrop-blur-md flex items-center justify-center">
                    <Heart
                      className={`w-6 h-6 ${isLiked ? 'fill-[#E83E79] text-[#E83E79]' : 'text-white'}`}
                    />
                  </span>
                  <span className="text-xs font-semibold tabular-nums">
                    {formatCompactCount(reel.likesCount)}
                  </span>
                </button>

                <button
                  onClick={() => onOpenComments(reel)}
                  aria-label="Comments"
                  className="flex flex-col items-center gap-1 min-w-[48px] cursor-pointer"
                >
                  <span className="w-11 h-11 rounded-full bg-black/30 backdrop-blur-md flex items-center justify-center">
                    <MessageCircle className="w-6 h-6 text-white" />
                  </span>
                  <span className="text-xs font-semibold tabular-nums">
                    {formatCompactCount(reel.commentsCount)}
                  </span>
                </button>

                <button
                  onClick={() => onShare(reel)}
                  aria-label="Share reel"
                  className="flex flex-col items-center gap-1 min-w-[48px] cursor-pointer"
                >
                  <span className="w-11 h-11 rounded-full bg-black/30 backdrop-blur-md flex items-center justify-center">
                    <Send className="w-5 h-5 text-white" />
                  </span>
                  <span className="text-xs font-semibold tabular-nums">
                    {formatCompactCount(reel.sharesCount)}
                  </span>
                </button>

                <button
                  onClick={() => onToggleSave(reel)}
                  aria-label="Save reel"
                  className="flex flex-col items-center gap-1 min-w-[48px] cursor-pointer"
                >
                  <span className="w-11 h-11 rounded-full bg-black/30 backdrop-blur-md flex items-center justify-center">
                    <Bookmark
                      className={`w-5 h-5 ${isSaved ? 'fill-[#E83E79] text-[#E83E79]' : 'text-white'}`}
                    />
                  </span>
                </button>
              </div>

              {/* Bottom Left Author + Caption */}
              <div className="absolute left-4 right-20 bottom-6 z-10 text-white space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => onOpenProfile(reel.authorUid)}
                    className="flex items-center gap-2.5 cursor-pointer min-w-0"
                  >
                    <SafeImage
                      src={reel.authorPhotoURL}
                      alt={reel.authorUsername}
                      fallbackLabel={reel.authorDisplayName}
                      isAvatar
                      className="w-9 h-9 rounded-full object-cover ring-2 ring-white/80 shrink-0"
                    />
                    <span className="text-sm font-semibold truncate">{reel.authorUsername}</span>
                  </button>
                  {!isOwn && (
                    <button
                      onClick={() => onToggleFollow(reel.authorUid)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                        isFollowing
                          ? 'border-white/50 bg-white/15 text-white'
                          : 'border-[#E83E79] bg-[#E83E79] text-white'
                      }`}
                    >
                      {isFollowing ? 'Following' : 'Follow'}
                    </button>
                  )}
                </div>

                {reel.caption && (
                  <p className="text-sm text-white/95 line-clamp-3 leading-snug">
                    {reel.caption}
                  </p>
                )}

                <div className="flex items-center gap-1.5 text-xs text-white/85">
                  <Music2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {reel.audioTitle || `${reel.authorUsername} · Original Audio`}
                  </span>
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
