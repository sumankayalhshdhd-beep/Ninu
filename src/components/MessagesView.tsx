import { useEffect, useRef, useState } from 'react';
import {
  collection,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  ArrowLeft,
  MessageSquarePlus,
  Send,
  X,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { sendDirectMessage } from '../lib/ninuService';
import {
  formatRelativeTime,
  NINU_LIMITS,
  type Conversation,
  type DirectMessage,
  type UserProfile,
} from '../types/ninu';
import { SafeImage } from './SafeImage';

interface MessagesViewProps {
  currentUser: UserProfile;
  conversations: Conversation[];
  users: UserProfile[];
  initialConversationId?: string | null;
  initialRecipient?: UserProfile | null;
  onClearInitial: () => void;
  onOpenProfile: (uid: string) => void;
  onOpenPostById: (postId: string) => void;
}

export function MessagesView({
  currentUser,
  conversations,
  users,
  initialConversationId,
  initialRecipient,
  onClearInitial,
  onOpenProfile,
  onOpenPostById,
}: MessagesViewProps) {
  const [selectedConvId, setSelectedConvId] = useState<string | null>(initialConversationId || null);
  const [draftRecipient, setDraftRecipient] = useState<UserProfile | null>(initialRecipient || null);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialConversationId) {
      setSelectedConvId(initialConversationId);
      setDraftRecipient(null);
      onClearInitial();
    } else if (initialRecipient) {
      const existing = conversations.find((c) => c.participantIds.includes(initialRecipient.uid));
      if (existing) {
        setSelectedConvId(existing.id);
        setDraftRecipient(null);
      } else {
        setSelectedConvId(null);
        setDraftRecipient(initialRecipient);
      }
      onClearInitial();
    }
  }, [initialConversationId, initialRecipient, conversations, onClearInitial]);

  const activeConversation = conversations.find((c) => c.id === selectedConvId) || null;

  const activePeer = activeConversation
    ? (() => {
        const peerUid = activeConversation.participantIds.find((id) => id !== currentUser.uid) || '';
        return (
          activeConversation.participantProfiles[peerUid] || {
            uid: peerUid,
            username: 'ninu_user',
            displayName: 'NINU User',
            photoURL: '',
          }
        );
      })()
    : draftRecipient;

  useEffect(() => {
    if (!selectedConvId) {
      setMessages([]);
      return;
    }
    const path = `conversations/${selectedConvId}/messages`;
    const q = query(
      collection(db, 'conversations', selectedConvId, 'messages'),
      where('conversationId', '==', selectedConvId),
      limit(100),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as DirectMessage);
        list.sort((a, b) => {
          const ta = a.createdAt?.toMillis?.() ?? 0;
          const tb = b.createdAt?.toMillis?.() ?? 0;
          return ta - tb;
        });
        setMessages(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, path),
    );
    return unsub;
  }, [selectedConvId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePeer || !text.trim()) return;
    setSending(true);
    try {
      const convId = await sendDirectMessage(currentUser, activePeer, text);
      setText('');
      setSelectedConvId(convId);
      setDraftRecipient(null);
    } finally {
      setSending(false);
    }
  };

  const handleStartWithUser = (user: UserProfile) => {
    const existing = conversations.find((c) => c.participantIds.includes(user.uid));
    if (existing) {
      setSelectedConvId(existing.id);
      setDraftRecipient(null);
    } else {
      setSelectedConvId(null);
      setDraftRecipient(user);
    }
    setPickerOpen(false);
    setSearchTerm('');
  };

  const candidateUsers = users
    .filter((u) => u.uid !== currentUser.uid)
    .filter((u) => {
      if (!searchTerm.trim()) return true;
      const q = searchTerm.toLowerCase();
      return u.username.toLowerCase().includes(q) || u.displayName.toLowerCase().includes(q);
    });

  const showThreadOnMobile = Boolean(activePeer);

  return (
    <div className="w-full max-w-5xl mx-auto md:px-6 md:py-5 h-[calc(100dvh-110px)] md:h-[calc(100dvh-2.5rem)]">
      <div className="h-full bg-white dark:bg-[#191015] md:border border-[#F2DFE6] dark:border-[#34212C] md:rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Conversation List */}
        <aside
          className={`md:col-span-4 border-r border-[#F2DFE6] dark:border-[#34212C] flex flex-col min-h-0 ${
            showThreadOnMobile ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="px-4 py-3.5 border-b border-[#F2DFE6] dark:border-[#34212C] flex items-center justify-between">
            <h1 className="font-display text-lg font-bold text-[#24161D] dark:text-[#FDF2F6]">
              Messages
            </h1>
            <button
              onClick={() => setPickerOpen(true)}
              aria-label="New message"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-[#FDF0F5] dark:bg-[#331A26] text-[#E83E79] flex items-center justify-center cursor-pointer hover:bg-[#FADCE8] dark:hover:bg-[#462133]"
            >
              <MessageSquarePlus className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {conversations.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6] mb-1">
                  Your inbox is quiet
                </p>
                <p className="text-xs text-[#6B515C] dark:text-[#B996A4] mb-4">
                  Start a direct chat with anyone on NINU.
                </p>
                <button
                  onClick={() => setPickerOpen(true)}
                  className="px-4 py-2 rounded-xl bg-[#E83E79] hover:bg-[#C92862] text-white text-xs font-semibold cursor-pointer min-h-[40px]"
                >
                  New Message
                </button>
              </div>
            ) : (
              conversations.map((conv) => {
                const peerUid = conv.participantIds.find((id) => id !== currentUser.uid) || '';
                const peer = conv.participantProfiles[peerUid] || {
                  uid: peerUid,
                  username: 'ninu_user',
                  displayName: 'NINU User',
                  photoURL: '',
                };
                const active = conv.id === selectedConvId;
                return (
                  <button
                    key={conv.id}
                    onClick={() => {
                      setSelectedConvId(conv.id);
                      setDraftRecipient(null);
                    }}
                    className={`w-full px-4 py-3 flex items-center gap-3 text-left transition-colors border-b border-[#FAF0F4] dark:border-[#271820] cursor-pointer ${
                      active
                        ? 'bg-[#FDF0F5] dark:bg-[#331A26]'
                        : 'hover:bg-[#FFF9FB] dark:hover:bg-[#22151C]'
                    }`}
                  >
                    <SafeImage
                      src={peer.photoURL}
                      alt={peer.displayName}
                      fallbackLabel={peer.displayName}
                      isAvatar
                      className="w-12 h-12 rounded-full object-cover shrink-0 border border-[#F2DFE6] dark:border-[#3B2632]"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6] truncate">
                          {peer.displayName}
                        </p>
                        <span className="text-[11px] text-[#9A7D89] shrink-0">
                          {formatRelativeTime(conv.lastMessageAt)}
                        </span>
                      </div>
                      <p className="text-xs text-[#6B515C] dark:text-[#B996A4] truncate mt-0.5">
                        {conv.lastSenderId === currentUser.uid ? 'You: ' : ''}
                        {conv.lastMessageText}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Active Thread */}
        <section
          className={`md:col-span-8 flex flex-col min-h-0 ${
            showThreadOnMobile ? 'flex' : 'hidden md:flex'
          }`}
        >
          {!activePeer ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-16 h-16 rounded-3xl bg-[#FDF0F5] dark:bg-[#331A26] text-[#E83E79] flex items-center justify-center mb-4">
                <Send className="w-7 h-7" />
              </div>
              <h2 className="font-display text-xl font-bold text-[#24161D] dark:text-[#FDF2F6] mb-1">
                Send a message
              </h2>
              <p className="text-sm text-[#6B515C] dark:text-[#B996A4] max-w-xs mb-5">
                Share photos, reels, and everyday updates privately in real time.
              </p>
              <button
                onClick={() => setPickerOpen(true)}
                className="px-5 py-2.5 rounded-xl bg-[#E83E79] hover:bg-[#C92862] text-white text-sm font-semibold cursor-pointer min-h-[44px]"
              >
                Start conversation
              </button>
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="px-4 py-3 border-b border-[#F2DFE6] dark:border-[#34212C] flex items-center gap-3">
                <button
                  onClick={() => {
                    setSelectedConvId(null);
                    setDraftRecipient(null);
                  }}
                  aria-label="Back to messages"
                  className="md:hidden min-w-[40px] min-h-[40px] -ml-2 flex items-center justify-center text-[#24161D] dark:text-[#FDF2F6] cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={() => onOpenProfile(activePeer.uid)}
                  className="flex items-center gap-3 cursor-pointer min-w-0"
                >
                  <SafeImage
                    src={activePeer.photoURL}
                    alt={activePeer.displayName}
                    fallbackLabel={activePeer.displayName}
                    isAvatar
                    className="w-10 h-10 rounded-full object-cover shrink-0 border border-[#F2DFE6] dark:border-[#3B2632]"
                  />
                  <div className="text-left min-w-0">
                    <p className="text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6] truncate">
                      {activePeer.displayName}
                    </p>
                    <p className="text-xs text-[#6B515C] dark:text-[#B996A4] truncate">
                      @{activePeer.username}
                    </p>
                  </div>
                </button>
              </div>

              {/* Message List */}
              <div className="flex-1 overflow-y-auto px-4 py-5 space-y-3 bg-[#FFFBFD] dark:bg-[#140D11]">
                {messages.length === 0 && (
                  <p className="text-center text-xs text-[#9A7D89] py-10">
                    Say hello to @{activePeer.username}
                  </p>
                )}
                {messages.map((msg) => {
                  const mine = msg.senderId === currentUser.uid;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                    >
                      {msg.sharedPostId && (
                        <button
                          onClick={() => onOpenPostById(msg.sharedPostId)}
                          className={`mb-1.5 w-52 rounded-2xl overflow-hidden border text-left cursor-pointer ${
                            mine
                              ? 'border-[#F7B8D0] bg-white dark:bg-[#24161D]'
                              : 'border-[#F2DFE6] dark:border-[#34212C] bg-white dark:bg-[#24161D]'
                          }`}
                        >
                          {msg.sharedPostMediaUrl && (
                            <SafeImage
                              src={msg.sharedPostMediaUrl}
                              alt="Shared post"
                              className="w-full h-36 object-cover"
                            />
                          )}
                          <p className="px-3 py-2 text-xs text-[#24161D] dark:text-[#FDF2F6] line-clamp-2">
                            {msg.sharedPostCaption || 'View shared post'}
                          </p>
                        </button>
                      )}
                      <div
                        className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed break-words ${
                          mine
                            ? 'bg-[#E83E79] text-white rounded-br-md'
                            : 'bg-white dark:bg-[#261720] text-[#24161D] dark:text-[#FDF2F6] border border-[#F2DFE6] dark:border-[#3B2632] rounded-bl-md'
                        }`}
                      >
                        {msg.text}
                      </div>
                      <span className="text-[10px] text-[#9A7D89] mt-1 px-1">
                        {formatRelativeTime(msg.createdAt)}
                      </span>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              {/* Input Composer */}
              <form
                onSubmit={handleSend}
                className="p-3 border-t border-[#F2DFE6] dark:border-[#34212C] bg-white dark:bg-[#191015] flex items-center gap-2"
              >
                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={NINU_LIMITS.MESSAGE_MAX}
                  placeholder={`Message ${activePeer.displayName}...`}
                  className="flex-1 h-11 rounded-full bg-[#FFF5F9] dark:bg-[#261720] border border-[#F2DFE6] dark:border-[#3A2430] px-4 text-sm text-[#24161D] dark:text-[#FDF2F6] placeholder:text-[#9A7D89] focus:outline-none focus:ring-2 focus:ring-[#E83E79]/35"
                />
                <button
                  type="submit"
                  disabled={sending || !text.trim()}
                  aria-label="Send message"
                  className="w-11 h-11 rounded-full bg-[#E83E79] hover:bg-[#C92862] text-white flex items-center justify-center disabled:opacity-50 cursor-pointer shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </section>
      </div>

      {/* New Message Picker Modal */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPickerOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#191015] border border-[#F2DFE6] dark:border-[#34212C] rounded-3xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#F2DFE6] dark:border-[#34212C] flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#24161D] dark:text-[#FDF2F6]">
                New message
              </h3>
              <button
                onClick={() => setPickerOpen(false)}
                aria-label="Close"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#6B515C] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search creators..."
                className="w-full h-10 px-3.5 rounded-xl bg-[#FFF5F9] dark:bg-[#261720] text-sm text-[#24161D] dark:text-[#FDF2F6] placeholder:text-[#9A7D89] focus:outline-none focus:ring-2 focus:ring-[#E83E79]/35 mb-3"
              />
              <div className="max-h-72 overflow-y-auto space-y-1">
                {candidateUsers.length === 0 ? (
                  <p className="text-sm text-[#9A7D89] py-8 text-center">
                    No other members have joined yet. Share your NINU link to invite friends.
                  </p>
                ) : (
                  candidateUsers.map((u) => (
                    <button
                      key={u.uid}
                      onClick={() => handleStartWithUser(u)}
                      className="w-full flex items-center gap-3 p-2.5 rounded-2xl hover:bg-[#FFF5F9] dark:hover:bg-[#261720] text-left cursor-pointer"
                    >
                      <SafeImage
                        src={u.photoURL}
                        alt={u.displayName}
                        fallbackLabel={u.displayName}
                        isAvatar
                        className="w-10 h-10 rounded-full object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6] truncate">
                          {u.displayName}
                        </p>
                        <p className="text-xs text-[#6B515C] dark:text-[#B996A4] truncate">
                          @{u.username}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
