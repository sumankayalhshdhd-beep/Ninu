import { useState } from 'react';
import { Check, Copy, Send, X } from 'lucide-react';
import { incrementPostShare, sendDirectMessage } from '../lib/ninuService';
import type { Post, UserProfile } from '../types/ninu';
import { SafeImage } from './SafeImage';

interface ShareModalProps {
  post: Post;
  currentUser: UserProfile;
  users: UserProfile[];
  onClose: () => void;
  onToast: (msg: string) => void;
}

export function ShareModal({ post, currentUser, users, onClose, onToast }: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const [sendingTo, setSendingTo] = useState<string | null>(null);
  const [note, setNote] = useState('');

  const shareUrl = `${window.location.origin}/?post=${encodeURIComponent(post.id)}`;
  const recipients = users.filter((u) => u.uid !== currentUser.uid);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      void incrementPostShare(post.id);
      onToast('Link copied to clipboard');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast('Could not copy link');
    }
  };

  const handleSend = async (recipient: UserProfile) => {
    setSendingTo(recipient.uid);
    try {
      await sendDirectMessage(
        currentUser,
        recipient,
        note.trim() || `Shared a ${post.type === 'reel' ? 'reel' : 'post'} from @${post.authorUsername}`,
        post,
      );
      onToast(`Sent to @${recipient.username}`);
      onClose();
    } finally {
      setSendingTo(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Share post"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white dark:bg-[#191015] border-t sm:border border-[#F2DFE6] dark:border-[#34212C] rounded-t-3xl sm:rounded-3xl overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-[#E8D2DB] dark:bg-[#49303C] rounded-full mx-auto mt-3 sm:hidden" />
        <div className="px-5 py-4 border-b border-[#F2DFE6] dark:border-[#34212C] flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-[#24161D] dark:text-[#FDF2F6]">
            Share
          </h3>
          <button
            onClick={onClose}
            aria-label="Close share dialog"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#6B515C] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center gap-3 p-3 rounded-2xl bg-[#FFF5F9] dark:bg-[#261720]">
            <SafeImage
              src={post.thumbnailUrl || post.mediaUrl}
              alt={post.caption || post.category}
              className="w-14 h-14 rounded-xl object-cover shrink-0"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6] truncate">
                @{post.authorUsername}
              </p>
              <p className="text-xs text-[#6B515C] dark:text-[#B996A4] line-clamp-2">
                {post.caption || `${post.category} ${post.type}`}
              </p>
            </div>
          </div>

          <button
            onClick={() => void handleCopy()}
            className="w-full h-11 rounded-xl border border-[#F2DFE6] dark:border-[#3A2430] flex items-center justify-center gap-2 text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6] hover:bg-[#FFF5F9] dark:hover:bg-[#261720] cursor-pointer"
          >
            {copied ? <Check className="w-4 h-4 text-[#E83E79]" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied link' : 'Copy post link'}</span>
          </button>

          {recipients.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-[#F2DFE6] dark:border-[#34212C]">
              <p className="text-xs font-semibold text-[#6B515C] dark:text-[#B996A4]">
                Send via Direct Message
              </p>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Write a message (optional)..."
                maxLength={200}
                className="w-full h-10 px-3.5 rounded-xl bg-[#FFF5F9] dark:bg-[#261720] text-sm text-[#24161D] dark:text-[#FDF2F6] placeholder:text-[#9A7D89] focus:outline-none focus:ring-2 focus:ring-[#E83E79]/35"
              />
              <div className="max-h-52 overflow-y-auto space-y-1">
                {recipients.map((user) => (
                  <div
                    key={user.uid}
                    className="flex items-center justify-between gap-3 py-2"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <SafeImage
                        src={user.photoURL}
                        alt={user.displayName}
                        fallbackLabel={user.displayName}
                        isAvatar
                        className="w-10 h-10 rounded-full object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6] truncate">
                          {user.displayName}
                        </p>
                        <p className="text-xs text-[#6B515C] dark:text-[#B996A4] truncate">
                          @{user.username}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() => void handleSend(user)}
                      disabled={sendingTo === user.uid}
                      className="px-4 py-2 rounded-xl bg-[#E83E79] hover:bg-[#C92862] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60 min-h-[36px]"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{sendingTo === user.uid ? 'Sending' : 'Send'}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
