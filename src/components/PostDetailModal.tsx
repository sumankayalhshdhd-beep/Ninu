import { useEffect, useState } from 'react';
import {
  collection,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import { Bookmark, Heart, Send, Trash2, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { addComment, deleteComment } from '../lib/ninuService';
import {
  formatCompactCount,
  formatRelativeTime,
  NINU_LIMITS,
  type Post,
  type PostComment,
  type UserProfile,
} from '../types/ninu';
import { SafeImage } from './SafeImage';

interface PostDetailModalProps {
  post: Post;
  currentUser: UserProfile;
  isLiked: boolean;
  isSaved: boolean;
  onToggleLike: (post: Post) => void;
  onToggleSave: (post: Post) => void;
  onShare: (post: Post) => void;
  onOpenProfile: (uid: string) => void;
  onDeletePost: (post: Post) => void;
  onClose: () => void;
}

export function PostDetailModal({
  post,
  currentUser,
  isLiked,
  isSaved,
  onToggleLike,
  onToggleSave,
  onShare,
  onOpenProfile,
  onDeletePost,
  onClose,
}: PostDetailModalProps) {
  const [comments, setComments] = useState<PostComment[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const path = `posts/${post.id}/comments`;
    const q = query(collection(db, 'posts', post.id, 'comments'), where('postId', '==', post.id), limit(50));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as PostComment);
        list.sort((a, b) => {
          const ta = a.createdAt?.toMillis?.() ?? 0;
          const tb = b.createdAt?.toMillis?.() ?? 0;
          return ta - tb;
        });
        setComments(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path),
    );
    return unsub;
  }, [post.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean) return;
    setSending(true);
    try {
      await addComment(post, currentUser, clean);
      setText('');
    } finally {
      setSending(false);
    }
  };

  const handleRemoveComment = async (cmt: PostComment) => {
    await deleteComment(post.id, cmt.id);
  };

  const isOwnPost = post.authorUid === currentUser.uid;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Post details"
      onClick={onClose}
    >
      <div
        className="w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-4xl bg-white dark:bg-[#191015] sm:rounded-3xl border border-[#F2DFE6] dark:border-[#34212C] overflow-hidden grid grid-cols-1 md:grid-cols-12"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Media Side */}
        <div className="md:col-span-7 bg-[#140D11] flex items-center justify-center max-h-[45vh] md:max-h-[88vh] overflow-hidden">
          {post.mediaType === 'video' ? (
            <video
              src={post.mediaUrl}
              controls
              playsInline
              className="w-full h-full object-contain max-h-[45vh] md:max-h-[88vh]"
            />
          ) : (
            <SafeImage
              src={post.mediaUrl}
              alt={post.caption || post.category}
              className="w-full h-full object-contain max-h-[45vh] md:max-h-[88vh]"
            />
          )}
        </div>

        {/* Comments Side */}
        <div className="md:col-span-5 flex flex-col max-h-[55vh] md:max-h-[88vh]">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#F2DFE6] dark:border-[#34212C]">
            <button
              onClick={() => {
                onOpenProfile(post.authorUid);
                onClose();
              }}
              className="flex items-center gap-2.5 cursor-pointer min-w-0"
            >
              <SafeImage
                src={post.authorPhotoURL}
                alt={post.authorUsername}
                fallbackLabel={post.authorDisplayName}
                isAvatar
                className="w-9 h-9 rounded-full object-cover shrink-0"
              />
              <div className="text-left min-w-0">
                <p className="text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6] truncate">
                  {post.authorUsername}
                </p>
                <p className="text-[11px] text-[#6B515C] dark:text-[#B996A4] truncate">
                  {post.location || post.category}
                </p>
              </div>
            </button>

            <div className="flex items-center gap-1">
              {isOwnPost && (
                <button
                  onClick={() => {
                    onDeletePost(post);
                    onClose();
                  }}
                  aria-label="Delete post"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#C92862] hover:bg-[#FDF0F5] dark:hover:bg-[#3A1E2B] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                onClick={onClose}
                aria-label="Close modal"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#6B515C] dark:text-[#B996A4] hover:bg-[#FFF5F9] dark:hover:bg-[#261720] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {post.caption && (
              <div className="flex items-start gap-3">
                <SafeImage
                  src={post.authorPhotoURL}
                  alt={post.authorUsername}
                  fallbackLabel={post.authorDisplayName}
                  isAvatar
                  className="w-8 h-8 rounded-full object-cover shrink-0"
                />
                <div className="min-w-0 text-sm">
                  <p className="text-[#24161D] dark:text-[#FDF2F6] break-words">
                    <span className="font-semibold mr-1.5">{post.authorUsername}</span>
                    {post.caption}
                  </p>
                  <p className="text-[11px] text-[#9A7D89] mt-1">
                    {formatRelativeTime(post.createdAt)}
                  </p>
                </div>
              </div>
            )}

            {comments.length === 0 ? (
              <p className="text-sm text-[#9A7D89] py-8 text-center">
                No comments yet. Start the conversation.
              </p>
            ) : (
              comments.map((cmt) => {
                const canDelete = cmt.authorUid === currentUser.uid || isOwnPost;
                return (
                  <div key={cmt.id} className="flex items-start justify-between gap-2 group">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        onClick={() => {
                          onOpenProfile(cmt.authorUid);
                          onClose();
                        }}
                        className="shrink-0 cursor-pointer"
                      >
                        <SafeImage
                          src={cmt.authorPhotoURL}
                          alt={cmt.authorUsername}
                          fallbackLabel={cmt.authorUsername}
                          isAvatar
                          className="w-8 h-8 rounded-full object-cover"
                        />
                      </button>
                      <div className="min-w-0 text-sm">
                        <p className="text-[#24161D] dark:text-[#FDF2F6] break-words">
                          <span className="font-semibold mr-1.5">{cmt.authorUsername}</span>
                          {cmt.text}
                        </p>
                        <p className="text-[11px] text-[#9A7D89] mt-0.5">
                          {formatRelativeTime(cmt.createdAt)}
                        </p>
                      </div>
                    </div>
                    {canDelete && (
                      <button
                        onClick={() => void handleRemoveComment(cmt)}
                        aria-label="Delete comment"
                        className="p-1.5 text-[#9A7D89] hover:text-[#C92862] opacity-70 hover:opacity-100 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="border-t border-[#F2DFE6] dark:border-[#34212C] px-4 py-3 space-y-2.5 bg-white dark:bg-[#191015] pb-safe">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => onToggleLike(post)}
                  aria-label="Like"
                  className="min-w-[40px] min-h-[40px] -ml-2 flex items-center justify-center rounded-xl hover:bg-[#FFF5F9] dark:hover:bg-[#2A1922] cursor-pointer"
                >
                  <Heart
                    className={`w-5 h-5 ${
                      isLiked ? 'fill-[#E83E79] text-[#E83E79]' : 'text-[#24161D] dark:text-[#FDF2F6]'
                    }`}
                  />
                </button>
                <button
                  onClick={() => onShare(post)}
                  aria-label="Share"
                  className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-[#FFF5F9] dark:hover:bg-[#2A1922] cursor-pointer text-[#24161D] dark:text-[#FDF2F6]"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
              <button
                onClick={() => onToggleSave(post)}
                aria-label="Save"
                className="min-w-[40px] min-h-[40px] -mr-2 flex items-center justify-center rounded-xl hover:bg-[#FFF5F9] dark:hover:bg-[#2A1922] cursor-pointer"
              >
                <Bookmark
                  className={`w-5 h-5 ${
                    isSaved ? 'fill-[#E83E79] text-[#E83E79]' : 'text-[#24161D] dark:text-[#FDF2F6]'
                  }`}
                />
              </button>
            </div>
            <p className="text-xs font-semibold text-[#24161D] dark:text-[#FDF2F6] tabular-nums">
              {formatCompactCount(post.likesCount)} likes · {formatCompactCount(post.commentsCount)} comments
            </p>
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={NINU_LIMITS.COMMENT_MAX}
                placeholder="Write a comment..."
                className="flex-1 h-10 rounded-xl bg-[#FFF5F9] dark:bg-[#261720] px-3.5 text-sm text-[#24161D] dark:text-[#FDF2F6] placeholder:text-[#9A7D89] focus:outline-none focus:ring-2 focus:ring-[#E83E79]/40"
              />
              <button
                type="submit"
                disabled={sending || !text.trim()}
                className="h-10 px-4 rounded-xl bg-[#E83E79] hover:bg-[#C92862] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                Post
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
