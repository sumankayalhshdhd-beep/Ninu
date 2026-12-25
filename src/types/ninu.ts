import type { Timestamp } from 'firebase/firestore';

export const NINU_LIMITS = {
  ID_MAX: 128,
  CONVERSATION_ID_MAX: 260,
  USERNAME_MIN: 2,
  USERNAME_MAX: 30,
  DISPLAY_NAME_MIN: 1,
  DISPLAY_NAME_MAX: 60,
  BIO_MAX: 240,
  WEBSITE_MAX: 200,
  URL_MAX: 1000,
  MEDIA_URL_MAX: 1500,
  CAPTION_MAX: 1200,
  STORY_CAPTION_MAX: 200,
  LOCATION_MAX: 80,
  AUDIO_MAX: 80,
  COMMENT_MIN: 1,
  COMMENT_MAX: 500,
  MESSAGE_MIN: 1,
  MESSAGE_MAX: 1000,
  LAST_MESSAGE_MAX: 300,
  NOTIF_MESSAGE_MAX: 200,
  EMAIL_MAX: 160,
} as const;

export const NINU_PATTERNS = {
  ID: /^[a-zA-Z0-9_-]+$/,
  USERNAME: /^[a-z0-9_.]+$/,
} as const;

export const POST_CATEGORIES = [
  'Lifestyle',
  'Style',
  'Design',
  'Travel',
  'Cafe',
  'Art',
] as const;

export type PostCategory = (typeof POST_CATEGORIES)[number];
export type PostType = 'photo' | 'reel';
export type MediaType = 'image' | 'video';
export type AspectRatioType = 'square' | 'portrait' | 'landscape' | 'vertical';
export type StoryBackdrop = 'rose' | 'blush' | 'petal' | 'berry' | 'pearl';
export type NotificationType = 'like' | 'comment' | 'follow' | 'message';

export type NavTab =
  | 'home'
  | 'explore'
  | 'reels'
  | 'messages'
  | 'notifications'
  | 'profile'
  | 'settings';

export interface UserProfile {
  uid: string;
  username: string;
  usernameLower: string;
  displayName: string;
  bio: string;
  website: string;
  photoURL: string;
  isPrivate: boolean;
  isPublicDirectory: boolean;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface UserSecret {
  uid: string;
  email: string;
  theme: 'light' | 'dark';
  notificationsEnabled: boolean;
  allowMessages: boolean;
  hasSeededDemo: boolean;
  updatedAt?: Timestamp | null;
}

export interface FollowEdge {
  followerUid: string;
  targetUid: string;
  followerUsername: string;
  followerDisplayName: string;
  followerPhotoURL: string;
  targetUsername: string;
  targetDisplayName: string;
  targetPhotoURL: string;
  createdAt?: Timestamp | null;
}

export interface Post {
  id: string;
  authorUid: string;
  authorUsername: string;
  authorDisplayName: string;
  authorPhotoURL: string;
  type: PostType;
  mediaType: MediaType;
  mediaUrl: string;
  thumbnailUrl: string;
  aspectRatio: AspectRatioType;
  caption: string;
  location: string;
  category: PostCategory;
  audioTitle: string;
  visibility: 'public' | 'private';
  likesCount: number;
  commentsCount: number;
  sharesCount: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface PostComment {
  id: string;
  postId: string;
  authorUid: string;
  authorUsername: string;
  authorPhotoURL: string;
  text: string;
  createdAt?: Timestamp | null;
}

export interface Story {
  id: string;
  authorUid: string;
  authorUsername: string;
  authorPhotoURL: string;
  mediaType: 'image' | 'video' | 'text';
  mediaUrl: string;
  caption: string;
  backdrop: StoryBackdrop;
  visibility: 'public';
  expiresAtMs: number;
  createdAt?: Timestamp | null;
}

export interface ParticipantSummary {
  uid: string;
  username: string;
  displayName: string;
  photoURL: string;
}

export interface Conversation {
  id: string;
  participantIds: string[];
  participantProfiles: Record<string, ParticipantSummary>;
  lastMessageText: string;
  lastSenderId: string;
  lastMessageAt?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface DirectMessage {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  sharedPostId: string;
  sharedPostMediaUrl: string;
  sharedPostCaption: string;
  createdAt?: Timestamp | null;
}

export interface AppNotification {
  id: string;
  recipientUid: string;
  actorUid: string;
  actorUsername: string;
  actorPhotoURL: string;
  type: NotificationType;
  postId: string;
  postThumbnailUrl: string;
  message: string;
  read: boolean;
  createdAt?: Timestamp | null;
}

export const GENERATED_MEDIA = {
  cafe: '/src/assets/images/ninu_post_cafe_1798232255255.jpg',
  streetwear: '/src/assets/images/ninu_post_streetwear_1798232255564.jpg',
  studio: '/src/assets/images/ninu_post_studio_1798232256311.jpg',
  sunset: '/src/assets/images/ninu_post_sunset_1798232256518.jpg',
  avatarBloom: '/src/assets/images/ninu_avatar_bloom_1798232257694.jpg',
  avatarRio: '/src/assets/images/ninu_avatar_rio_1798232255743.jpg',
} as const;

export function formatRelativeTime(timestamp?: Timestamp | null): string {
  if (!timestamp) return 'Just now';
  const date = typeof timestamp.toDate === 'function' ? timestamp.toDate() : new Date();
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'Now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d`;
  const diffWk = Math.floor(diffDay / 7);
  if (diffWk < 5) return `${diffWk}w`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatCompactCount(count: number): string {
  if (!Number.isFinite(count) || count < 0) return '0';
  if (count < 1000) return String(count);
  if (count < 1000000) return `${(count / 1000).toFixed(count % 1000 === 0 ? 0 : 1)}k`;
  return `${(count / 1000000).toFixed(1)}m`;
}
