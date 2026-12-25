import { Bell, CheckCheck, Heart, MessageCircle, Send, UserPlus } from 'lucide-react';
import { formatRelativeTime, type AppNotification } from '../types/ninu';
import { SafeImage } from './SafeImage';

interface NotificationsViewProps {
  notifications: AppNotification[];
  onMarkAllRead: () => void;
  onOpenNotification: (n: AppNotification) => void;
}

export function NotificationsView({
  notifications,
  onMarkAllRead,
  onOpenNotification,
}: NotificationsViewProps) {
  const unreadCount = notifications.filter((n) => !n.read).length;

  const getIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'like':
        return <Heart className="w-4 h-4 fill-[#E83E79] text-[#E83E79]" />;
      case 'comment':
        return <MessageCircle className="w-4 h-4 text-[#E83E79]" />;
      case 'follow':
        return <UserPlus className="w-4 h-4 text-[#E83E79]" />;
      case 'message':
        return <Send className="w-4 h-4 text-[#E83E79]" />;
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto px-4 sm:px-6 py-5 pb-24 md:pb-10">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#24161D] dark:text-[#FDF2F6]">
            Notifications
          </h1>
          <p className="text-xs text-[#6B515C] dark:text-[#B996A4]">
            {unreadCount > 0 ? `${unreadCount} unread updates` : 'You are all caught up'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={onMarkAllRead}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FDF0F5] dark:bg-[#331A26] text-[#E83E79] text-xs font-semibold hover:bg-[#FADCE8] dark:hover:bg-[#462133] cursor-pointer min-h-[38px]"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="bg-white dark:bg-[#191015] border border-[#F2DFE6] dark:border-[#34212C] rounded-3xl p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#FDF0F5] dark:bg-[#331A26] text-[#E83E79] flex items-center justify-center mx-auto mb-4">
            <Bell className="w-7 h-7" />
          </div>
          <h2 className="font-display text-lg font-bold text-[#24161D] dark:text-[#FDF2F6] mb-1">
            No notifications yet
          </h2>
          <p className="text-sm text-[#6B515C] dark:text-[#B996A4]">
            Likes, comments, new followers, and messages will appear here in real time.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#191015] border border-[#F2DFE6] dark:border-[#34212C] rounded-3xl overflow-hidden divide-y divide-[#FAF0F4] dark:divide-[#291922]">
          {notifications.map((notif) => (
            <button
              key={notif.id}
              onClick={() => onOpenNotification(notif)}
              className={`w-full px-4 py-3.5 flex items-center gap-3.5 text-left transition-colors cursor-pointer ${
                notif.read
                  ? 'hover:bg-[#FFF9FB] dark:hover:bg-[#22151C]'
                  : 'bg-[#FFF3F8] dark:bg-[#2D1823] hover:bg-[#FDEBF3] dark:hover:bg-[#381E2B]'
              }`}
            >
              <div className="relative shrink-0">
                <SafeImage
                  src={notif.actorPhotoURL}
                  alt={notif.actorUsername}
                  fallbackLabel={notif.actorUsername}
                  isAvatar
                  className="w-11 h-11 rounded-full object-cover border border-[#F2DFE6] dark:border-[#3B2632]"
                />
                <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-white dark:bg-[#191015] border border-[#F2DFE6] dark:border-[#3B2632] flex items-center justify-center">
                  {getIcon(notif.type)}
                </span>
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm text-[#24161D] dark:text-[#FDF2F6] leading-snug">
                  <span className="font-semibold mr-1">{notif.actorUsername}</span>
                  <span className="text-[#4B353F] dark:text-[#DEC2CD]">{notif.message}</span>
                </p>
                <p className="text-xs text-[#9A7D89] mt-0.5">
                  {formatRelativeTime(notif.createdAt)}
                </p>
              </div>

              {notif.postThumbnailUrl && (
                <SafeImage
                  src={notif.postThumbnailUrl}
                  alt="Post preview"
                  className="w-12 h-12 rounded-xl object-cover shrink-0 border border-[#F2DFE6] dark:border-[#3B2632]"
                />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
