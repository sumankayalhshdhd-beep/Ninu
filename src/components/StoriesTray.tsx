import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Send, Trash2, X } from 'lucide-react';
import { deleteStory, sendDirectMessage } from '../lib/ninuService';
import { formatRelativeTime, type Story, type StoryBackdrop, type UserProfile } from '../types/ninu';
import { SafeImage } from './SafeImage';

export const STORY_BACKDROPS: Record<StoryBackdrop, string> = {
  rose: 'from-[#E83E79] via-[#F26699] to-[#FDA4C3]',
  blush: 'from-[#FCE7F0] via-[#F9D3E3] to-[#F4A6C5]',
  petal: 'from-[#FF9EBE] via-[#F472A8] to-[#D9467E]',
  berry: 'from-[#7A1E43] via-[#B42A5E] to-[#E83E79]',
  pearl: 'from-[#FFFFFF] via-[#FFF0F6] to-[#F7D6E4]',
};

export interface StoryGroup {
  authorUid: string;
  authorUsername: string;
  authorPhotoURL: string;
  stories: Story[];
}

interface StoriesTrayProps {
  stories: Story[];
  currentUser: UserProfile;
  seenStoryIds: Set<string>;
  onOpenStoryGroup: (group: StoryGroup, startIndex?: number) => void;
  onCreateStory: () => void;
}

export function StoriesTray({
  stories,
  currentUser,
  seenStoryIds,
  onOpenStoryGroup,
  onCreateStory,
}: StoriesTrayProps) {
  const groups = useMemo<StoryGroup[]>(() => {
    const now = Date.now();
    const active = stories.filter((s) => s.expiresAtMs > now);
    const map = new Map<string, StoryGroup>();
    active.forEach((s) => {
      const existing = map.get(s.authorUid);
      if (existing) {
        existing.stories.push(s);
      } else {
        map.set(s.authorUid, {
          authorUid: s.authorUid,
          authorUsername: s.authorUsername,
          authorPhotoURL: s.authorPhotoURL,
          stories: [s],
        });
      }
    });
    const list = Array.from(map.values());
    list.sort((a, b) => {
      if (a.authorUid === currentUser.uid) return -1;
      if (b.authorUid === currentUser.uid) return 1;
      return 0;
    });
    return list;
  }, [stories, currentUser.uid]);

  const myGroup = groups.find((g) => g.authorUid === currentUser.uid);
  const otherGroups = groups.filter((g) => g.authorUid !== currentUser.uid);

  return (
    <section
      aria-label="Stories"
      className="flex items-start gap-4 overflow-x-auto no-scrollbar pb-2 px-1"
    >
      {/* Your Story */}
      <div className="flex flex-col items-center gap-1.5 shrink-0 w-[68px]">
        <div className="relative">
          <button
            onClick={() => (myGroup ? onOpenStoryGroup(myGroup, 0) : onCreateStory())}
            aria-label={myGroup ? 'View your story' : 'Add to your story'}
            className={`w-[64px] h-[64px] rounded-full p-[2.5px] cursor-pointer transition-transform active:scale-95 ${
              myGroup
                ? myGroup.stories.every((s) => seenStoryIds.has(s.id))
                  ? 'bg-[#E5D3DA] dark:bg-[#49303C]'
                  : 'bg-gradient-to-tr from-[#C92862] via-[#E83E79] to-[#F9A8C9]'
                : 'bg-[#F2DFE6] dark:bg-[#3A2430]'
            }`}
          >
            <div className="w-full h-full rounded-full p-[2px] bg-white dark:bg-[#140D11]">
              <SafeImage
                src={currentUser.photoURL}
                alt={currentUser.displayName}
                fallbackLabel={currentUser.displayName}
                isAvatar
                className="w-full h-full rounded-full object-cover"
              />
            </div>
          </button>
          <button
            onClick={onCreateStory}
            aria-label="Create new story"
            className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#E83E79] hover:bg-[#C92862] text-white border-2 border-white dark:border-[#140D11] flex items-center justify-center cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.8} />
          </button>
        </div>
        <span className="text-[11px] text-[#6B515C] dark:text-[#CFAEB9] truncate w-full text-center font-medium">
          Your story
        </span>
      </div>

      {/* Other users' stories */}
      {otherGroups.map((group) => {
        const allSeen = group.stories.every((s) => seenStoryIds.has(s.id));
        return (
          <button
            key={group.authorUid}
            onClick={() => onOpenStoryGroup(group, 0)}
            className="flex flex-col items-center gap-1.5 shrink-0 w-[68px] cursor-pointer group"
          >
            <div
              className={`w-[64px] h-[64px] rounded-full p-[2.5px] transition-transform group-active:scale-95 ${
                allSeen
                  ? 'bg-[#E5D3DA] dark:bg-[#49303C]'
                  : 'bg-gradient-to-tr from-[#C92862] via-[#E83E79] to-[#F9A8C9]'
              }`}
            >
              <div className="w-full h-full rounded-full p-[2px] bg-white dark:bg-[#140D11]">
                <SafeImage
                  src={group.authorPhotoURL}
                  alt={group.authorUsername}
                  fallbackLabel={group.authorUsername}
                  isAvatar
                  className="w-full h-full rounded-full object-cover"
                />
              </div>
            </div>
            <span className="text-[11px] text-[#24161D] dark:text-[#FDF2F6] truncate w-full text-center font-medium">
              {group.authorUsername}
            </span>
          </button>
        );
      })}
    </section>
  );
}

interface StoryViewerModalProps {
  group: StoryGroup;
  startIndex: number;
  currentUser: UserProfile;
  onMarkSeen: (storyId: string) => void;
  onClose: () => void;
  onDeleted: () => void;
  onOpenProfile: (uid: string) => void;
  onToast: (msg: string) => void;
}

export function StoryViewerModal({
  group,
  startIndex,
  currentUser,
  onMarkSeen,
  onClose,
  onDeleted,
  onOpenProfile,
  onToast,
}: StoryViewerModalProps) {
  const [index, setIndex] = useState(startIndex);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [paused, setPaused] = useState(false);

  const story = group.stories[index];

  useEffect(() => {
    if (!story) {
      onClose();
      return;
    }
    onMarkSeen(story.id);
  }, [story, onMarkSeen, onClose]);

  useEffect(() => {
    if (!story || paused || story.mediaType === 'video') return;
    const timer = window.setTimeout(() => {
      if (index < group.stories.length - 1) {
        setIndex((i) => i + 1);
      } else {
        onClose();
      }
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [story, index, group.stories.length, paused, onClose]);

  if (!story) return null;

  const isOwn = story.authorUid === currentUser.uid;
  const isLightBackdrop = story.backdrop === 'blush' || story.backdrop === 'pearl';

  const handleNext = () => {
    if (index < group.stories.length - 1) setIndex(index + 1);
    else onClose();
  };

  const handlePrev = () => {
    if (index > 0) setIndex(index - 1);
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = reply.trim();
    if (!clean || isOwn) return;
    setSending(true);
    try {
      await sendDirectMessage(
        currentUser,
        {
          uid: story.authorUid,
          username: story.authorUsername,
          displayName: story.authorUsername,
          photoURL: story.authorPhotoURL,
        },
        `Replied to your story: ${clean}`,
      );
      setReply('');
      onToast(`Reply sent to @${story.authorUsername}`);
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async () => {
    await deleteStory(story.id);
    onToast('Story removed');
    onDeleted();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Story viewer"
    >
      <div
        className="relative w-full h-full sm:w-[400px] sm:h-[710px] sm:max-h-[92vh] sm:rounded-3xl overflow-hidden bg-[#1D1218] flex flex-col justify-between"
        onMouseDown={() => setPaused(true)}
        onMouseUp={() => setPaused(false)}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setPaused(false)}
      >
        {/* Background Media */}
        {story.mediaType === 'video' && story.mediaUrl ? (
          <video
            src={story.mediaUrl}
            autoPlay
            playsInline
            controls={false}
            onEnded={handleNext}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : story.mediaType === 'image' && story.mediaUrl ? (
          <SafeImage
            src={story.mediaUrl}
            alt={story.caption || `${story.authorUsername} story`}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div
            className={`absolute inset-0 bg-gradient-to-br ${STORY_BACKDROPS[story.backdrop] || STORY_BACKDROPS.rose} flex items-center justify-center p-8`}
          >
            <p
              className={`font-display text-2xl sm:text-3xl font-bold text-center leading-snug ${
                isLightBackdrop ? 'text-[#24161D]' : 'text-white'
              }`}
              style={{ textWrap: 'balance' }}
            >
              {story.caption}
            </p>
          </div>
        )}

        {/* Scrim */}
        {story.mediaType !== 'text' && (
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/70 pointer-events-none" />
        )}

        {/* Top Bar + Progress Bars */}
        <div className="relative z-10 p-4 pt-safe">
          <div className="flex items-center gap-1.5 mb-3">
            {group.stories.map((s, idx) => (
              <div key={s.id} className="h-[3px] flex-1 bg-white/35 rounded-full overflow-hidden">
                {idx < index ? (
                  <div className="h-full w-full bg-white" />
                ) : idx === index ? (
                  <div
                    key={`${s.id}-${paused ? 'p' : 'r'}`}
                    className={`h-full w-full bg-white ${paused ? '' : 'animate-story-fill'}`}
                  />
                ) : null}
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onOpenProfile(story.authorUid);
                onClose();
              }}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <SafeImage
                src={story.authorPhotoURL}
                alt={story.authorUsername}
                fallbackLabel={story.authorUsername}
                isAvatar
                className="w-9 h-9 rounded-full object-cover ring-2 ring-white/80"
              />
              <div className="text-left">
                <p className="text-sm font-semibold text-white drop-shadow-sm">
                  {story.authorUsername}
                </p>
                <p className="text-[11px] text-white/80">
                  {formatRelativeTime(story.createdAt)}
                </p>
              </div>
            </button>

            <div className="flex items-center gap-1">
              {isOwn && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleDelete();
                  }}
                  aria-label="Delete story"
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center text-white/90 hover:text-white cursor-pointer"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                aria-label="Close story"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-white/90 hover:text-white cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
          </div>
        </div>

        {/* Left/Right Tap Navigation */}
        <div className="absolute inset-y-20 inset-x-0 z-10 flex">
          <button
            onClick={handlePrev}
            aria-label="Previous story"
            className="flex-1 cursor-pointer focus:outline-none"
          />
          <button
            onClick={handleNext}
            aria-label="Next story"
            className="flex-1 cursor-pointer focus:outline-none"
          />
        </div>

        {/* Desktop Nav Chevrons */}
        {index > 0 && (
          <button
            onClick={handlePrev}
            aria-label="Previous"
            className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/20 hover:bg-white/35 text-white items-center justify-center backdrop-blur-sm cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}
        {index < group.stories.length - 1 && (
          <button
            onClick={handleNext}
            aria-label="Next"
            className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/20 hover:bg-white/35 text-white items-center justify-center backdrop-blur-sm cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        )}

        {/* Bottom Caption + Reply */}
        <div className="relative z-20 p-4 pb-safe flex flex-col gap-3">
          {story.mediaType !== 'text' && story.caption && (
            <p className="text-sm text-white font-medium text-center drop-shadow-sm px-2">
              {story.caption}
            </p>
          )}
          {!isOwn && (
            <form
              onSubmit={handleReply}
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder={`Reply to ${story.authorUsername}...`}
                maxLength={200}
                className="flex-1 h-11 rounded-full bg-black/40 border border-white/35 text-white placeholder:text-white/70 px-4 text-sm backdrop-blur-md focus:outline-none focus:border-white"
              />
              <button
                type="submit"
                disabled={sending || !reply.trim()}
                aria-label="Send reply"
                className="w-11 h-11 rounded-full bg-[#E83E79] hover:bg-[#C92862] text-white flex items-center justify-center disabled:opacity-50 cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
