import { useRef, useState } from 'react';
import {
  Bookmark,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Play,
  Send,
  Trash2,
} from 'lucide-react';
import {
  formatCompactCount,
  formatRelativeTime,
  NINU_LIMITS,
  type Post,
  type UserProfile,
} from '../types/ninu';
import { SafeImage } from './SafeImage';

interface PostCardProps {
  post: Post;
  currentUser: UserProfile;
  isLiked: boolean;
  isSaved: boolean;
  isFollowingAuthor: boolean;
  onToggleLike: (post: Post) => void;
  onToggleSave: (post: Post) => void;
  onOpenComments: (post: Post) => void;
  onShare: (post: Post) => void;
  onQuickComment: (post: Post, text: string) => Promise<void>;
  onOpenProfile: (uid: string) => void;
  onToggleFollow: (targetUid: string) => void;
  onDeletePost?: (post: Post) => void;
}

export function PostCard({
  post,
  currentUser,
  isLiked,
  isSaved,
  isFollowingAuthor,
  onToggleLike,
  onToggleSave,
  onOpenComments,
  onShare,
  onQuickComment,
  onOpenProfile,
  onToggleFollow,
  onDeletePost,
}: PostCardProps) {
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showHeartBurst, setShowHeartBurst] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const lastTapRef = useRef<number>(0);

  const isOwn = post.authorUid === currentUser.uid;

  const handleMediaTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      if (!isLiked) {
        onToggleLike(post);
      }
      setShowHeartBurst(true);
      window.setTimeout(() => setShowHeartBurst(false), 820);
    }
    lastTapRef.current = now;
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = commentText.trim();
    if (!clean) return;
    setSubmitting(true);
    try {
      await onQuickComment(post, clean);
      setCommentText('');
    } finally {
      setSubmitting(false);
    }
  };

  const aspectClass =
    post.aspectRatio === 'landscape'
      ? 'aspect-[4/3]'
      : post.aspectRatio === 'portrait' || post.aspectRatio === 'vertical'
        ? 'aspect-[4/5]'
        : 'aspect-square';

  return (
    <article className="bg-white dark:bg-[#191015] border-b sm:border border-[#F2DFE6] dark:border-[#34212C] sm:rounded-3xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => onOpenProfile(post.authorUid)}
            className="shrink-0 cursor-pointer"
            aria-label={`Open ${post.authorUsername}'s profile`}
          >
            <SafeImage
              src={post.authorPhotoURL}
              alt={post.authorUsername}
              fallbackLabel={post.authorDisplayName}
              isAvatar
              className="w-10 h-10 rounded-full object-cover border border-[#F2DFE6] dark:border-[#3B2632]"
            />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <button
                onClick={() => onOpenProfile(post.authorUid)}
                className="text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6] hover:text-[#E83E79] transition-colors truncate cursor-pointer"
              >
                {post.authorUsername}
              </button>
              <span className="text-xs text-[#9A7D89]" aria-hidden="true">·</span>
              <span className="text-xs text-[#6B515C] dark:text-[#B996A4] whitespace-nowrap">
                {formatRelativeTime(post.createdAt)}
              </span>
              {!isOwn && (
                <>
                  <span className="text-xs text-[#9A7D89]" aria-hidden="true">·</span>
                  <button
                    onClick={() => onToggleFollow(post.authorUid)}
                    className={`text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      isFollowingAuthor
                        ? 'text-[#6B515C] dark:text-[#B996A4]'
                        : 'text-[#E83E79] hover:text-[#C92862]'
                    }`}
                  >
                    {isFollowingAuthor ? 'Following' : 'Follow'}
                  </button>
                </>
              )}
            </div>
            {(post.location || post.category) && (
              <p className="text-xs text-[#6B515C] dark:text-[#B996A4] truncate">
                {post.location ? `${post.location} · ${post.category}` : post.category}
              </p>
            )}
          </div>
        </div>

        <div className="relative">
          <button
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Post options"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#6B515C] dark:text-[#B996A4] hover:bg-[#FFF5F9] dark:hover:bg-[#261720] cursor-pointer"
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>
          {menuOpen && (
            <div
              className="absolute right-0 top-10 z-20 w-44 bg-white dark:bg-[#23171E] border border-[#F2DFE6] dark:border-[#3E2835] rounded-2xl shadow-lg py-1.5"
              onMouseLeave={() => setMenuOpen(false)}
            >
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onOpenComments(post);
                }}
                className="w-full px-4 py-2 text-left text-sm text-[#24161D] dark:text-[#FDF2F6] hover:bg-[#FFF5F9] dark:hover:bg-[#311F2A] cursor-pointer"
              >
                Open post
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  onShare(post);
                }}
                className="w-full px-4 py-2 text-left text-sm text-[#24161D] dark:text-[#FDF2F6] hover:bg-[#FFF5F9] dark:hover:bg-[#311F2A] cursor-pointer"
              >
                Share
              </button>
              {isOwn && onDeletePost && (
                <button
                  onClick={() => {
                    setMenuOpen(false);
                    onDeletePost(post);
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-[#C92862] hover:bg-[#FDF0F5] dark:hover:bg-[#3A1E2B] flex items-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Media Canvas */}
      <div
        className={`relative w-full ${aspectClass} bg-[#FDF0F5] dark:bg-[#23171E] overflow-hidden cursor-pointer select-none`}
        onClick={handleMediaTap}
      >
        {post.mediaType === 'video' ? (
          <video
            src={post.mediaUrl}
            poster={post.thumbnailUrl || undefined}
            controls
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <SafeImage
            src={post.mediaUrl}
            alt={post.caption || `Post by ${post.authorUsername}`}
            fallbackLabel={post.category}
            className="w-full h-full object-cover"
          />
        )}

        {post.type === 'reel' && (
          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-sm text-white text-[11px] font-medium flex items-center gap-1">
            <Play className="w-3 h-3 fill-white" />
            <span>Reel</span>
          </span>
        )}

        {showHeartBurst && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <Heart className="w-24 h-24 text-white fill-[#E83E79] drop-shadow-2xl animate-heart-pop" />
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="px-4 pt-3 pb-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1">
            <button
              onClick={() => onToggleLike(post)}
              aria-label={isLiked ? 'Unlike post' : 'Like post'}
              className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center rounded-xl hover:bg-[#FFF5F9] dark:hover:bg-[#2A1922] transition-colors cursor-pointer"
            >
              <Heart
                className={`w-[23px] h-[23px] transition-transform active:scale-90 ${
                  isLiked
                    ? 'fill-[#E83E79] text-[#E83E79]'
                    : 'text-[#24161D] dark:text-[#FDF2F6]'
                }`}
                strokeWidth={1.9}
              />
            </button>
            <button
              onClick={() => onOpenComments(post)}
              aria-label="Comment on post"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-[#FFF5F9] dark:hover:bg-[#2A1922] transition-colors cursor-pointer text-[#24161D] dark:text-[#FDF2F6]"
            >
              <MessageCircle className="w-[22px] h-[22px]" strokeWidth={1.9} />
            </button>
            <button
              onClick={() => onShare(post)}
              aria-label="Share post"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-[#FFF5F9] dark:hover:bg-[#2A1922] transition-colors cursor-pointer text-[#24161D] dark:text-[#FDF2F6]"
            >
              <Send className="w-[21px] h-[21px]" strokeWidth={1.9} />
            </button>
          </div>

          <button
            onClick={() => onToggleSave(post)}
            aria-label={isSaved ? 'Remove bookmark' : 'Save post'}
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl hover:bg-[#FFF5F9] dark:hover:bg-[#2A1922] transition-colors cursor-pointer"
          >
            <Bookmark
              className={`w-[22px] h-[22px] ${
                isSaved
                  ? 'fill-[#E83E79] text-[#E83E79]'
                  : 'text-[#24161D] dark:text-[#FDF2F6]'
              }`}
              strokeWidth={1.9}
            />
          </button>
        </div>

        {/* Counts */}
        <div className="flex items-center gap-3 text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6] tabular-nums mb-1.5">
          <span>{formatCompactCount(post.likesCount)} likes</span>
          {post.sharesCount > 0 && (
            <>
              <span className="text-[#9A7D89] font-normal" aria-hidden="true">·</span>
              <span className="text-xs font-medium text-[#6B515C] dark:text-[#B996A4]">
                {formatCompactCount(post.sharesCount)} shares
              </span>
            </>
          )}
        </div>

        {/* Caption */}
        {post.caption && (
          <p className="text-sm text-[#24161D] dark:text-[#FDF2F6] leading-relaxed mb-1.5">
            <button
              onClick={() => onOpenProfile(post.authorUid)}
              className="font-semibold mr-1.5 hover:text-[#E83E79] cursor-pointer"
            >
              {post.authorUsername}
            </button>
            <span className="text-[#3A2730] dark:text-[#EAD8DF] break-words">{post.caption}</span>
          </p>
        )}

        {/* View Comments link */}
        {post.commentsCount > 0 && (
          <button
            onClick={() => onOpenComments(post)}
            className="text-xs font-medium text-[#6B515C] dark:text-[#B996A4] hover:text-[#E83E79] mb-2 cursor-pointer"
          >
            View all {formatCompactCount(post.commentsCount)} comments
          </button>
        )}

        {/* Inline quick comment */}
        <form
          onSubmit={handleCommentSubmit}
          className="flex items-center gap-2 pt-2 border-t border-[#F9ECF1] dark:border-[#2C1C25]"
        >
          <input
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            maxLength={NINU_LIMITS.COMMENT_MAX}
            placeholder="Add a comment..."
            className="flex-1 bg-transparent text-sm text-[#24161D] dark:text-[#FDF2F6] placeholder:text-[#9A7D89] focus:outline-none py-1.5"
          />
          {commentText.trim() && (
            <button
              type="submit"
              disabled={submitting}
              className="text-xs font-semibold text-[#E83E79] hover:text-[#C92862] px-2 py-1 cursor-pointer disabled:opacity-50"
            >
              Post
            </button>
          )}
        </form>
      </div>
    </article>
  );
}
