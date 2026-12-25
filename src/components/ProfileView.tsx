import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Film,
  Grid3x3,
  Heart,
  Link as LinkIcon,
  Lock,
  MessageCircle,
  Play,
  Settings,
  Upload,
  X,
} from 'lucide-react';
import { fetchFollowList, updateUserProfile, uploadMediaFile } from '../lib/ninuService';
import {
  formatCompactCount,
  NINU_LIMITS,
  type FollowEdge,
  type Post,
  type UserProfile,
} from '../types/ninu';
import { SafeImage } from './SafeImage';

interface ProfileViewProps {
  profile: UserProfile;
  currentUser: UserProfile;
  posts: Post[];
  savedPostIds: Set<string>;
  allPosts: Post[];
  isFollowing: boolean;
  followingIds: Set<string>;
  onToggleFollow: (targetUid: string) => void;
  onMessageUser: (user: UserProfile) => void;
  onOpenPost: (post: Post) => void;
  onOpenProfile: (uid: string) => void;
  onOpenSettings: () => void;
  onOpenCreate: () => void;
  onProfileUpdated: () => void;
  onToast: (msg: string) => void;
}

export function ProfileView({
  profile,
  currentUser,
  posts,
  savedPostIds,
  allPosts,
  isFollowing,
  followingIds,
  onToggleFollow,
  onMessageUser,
  onOpenPost,
  onOpenProfile,
  onOpenSettings,
  onOpenCreate,
  onProfileUpdated,
  onToast,
}: ProfileViewProps) {
  const isOwn = profile.uid === currentUser.uid;
  const [tab, setTab] = useState<'posts' | 'reels' | 'saved'>('posts');
  const [editOpen, setEditOpen] = useState(false);
  const [followModal, setFollowModal] = useState<'followers' | 'following' | null>(null);
  const [followList, setFollowList] = useState<FollowEdge[]>([]);
  const [loadingList, setLoadingList] = useState(false);

  // Edit profile state
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [website, setWebsite] = useState(profile.website);
  const [photoURL, setPhotoURL] = useState(profile.photoURL);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setUsername(profile.username);
    setBio(profile.bio);
    setWebsite(profile.website);
    setPhotoURL(profile.photoURL);
    setTab('posts');
  }, [profile]);

  const userPosts = posts.filter((p) => p.type === 'photo');
  const userReels = posts.filter((p) => p.type === 'reel');
  const savedPosts = isOwn ? allPosts.filter((p) => savedPostIds.has(p.id)) : [];

  const gridItems = tab === 'posts' ? userPosts : tab === 'reels' ? userReels : savedPosts;

  const openFollowModal = async (kind: 'followers' | 'following') => {
    setFollowModal(kind);
    setLoadingList(true);
    try {
      const list = await fetchFollowList(profile.uid, kind);
      setFollowList(list);
    } finally {
      setLoadingList(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const url = await uploadMediaFile(currentUser.uid, file, 'avatars');
      setPhotoURL(url);
      onToast('Avatar ready — save profile to apply');
    } catch {
      onToast('Storage upload unavailable — you can paste an avatar URL');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateUserProfile(currentUser.uid, {
        username,
        displayName,
        bio,
        website,
        photoURL,
        isPrivate: profile.isPrivate,
      });
      onToast('Profile updated');
      setEditOpen(false);
      onProfileUpdated();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-12">
      {/* Profile Header */}
      <header className="flex flex-col sm:flex-row sm:items-start gap-6 sm:gap-10 pb-8 border-b border-[#F2DFE6] dark:border-[#34212C]">
        <div className="flex items-center gap-6 sm:block shrink-0">
          <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full p-1 bg-gradient-to-tr from-[#C92862] via-[#E83E79] to-[#F9A8C9]">
            <div className="w-full h-full rounded-full p-1 bg-white dark:bg-[#140D11]">
              <SafeImage
                src={profile.photoURL}
                alt={profile.displayName}
                fallbackLabel={profile.displayName}
                isAvatar
                className="w-full h-full rounded-full object-cover"
              />
            </div>
          </div>

          {/* Mobile stats next to avatar */}
          <div className="flex sm:hidden flex-1 justify-around text-center tabular-nums">
            <div>
              <p className="text-lg font-bold text-[#24161D] dark:text-[#FDF2F6]">
                {formatCompactCount(posts.length || profile.postsCount)}
              </p>
              <p className="text-xs text-[#6B515C] dark:text-[#B996A4]">Posts</p>
            </div>
            <button onClick={() => void openFollowModal('followers')} className="cursor-pointer">
              <p className="text-lg font-bold text-[#24161D] dark:text-[#FDF2F6]">
                {formatCompactCount(profile.followersCount)}
              </p>
              <p className="text-xs text-[#6B515C] dark:text-[#B996A4]">Followers</p>
            </button>
            <button onClick={() => void openFollowModal('following')} className="cursor-pointer">
              <p className="text-lg font-bold text-[#24161D] dark:text-[#FDF2F6]">
                {formatCompactCount(profile.followingCount)}
              </p>
              <p className="text-xs text-[#6B515C] dark:text-[#B996A4]">Following</p>
            </button>
          </div>
        </div>

        <div className="flex-1 min-w-0 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-bold text-[#24161D] dark:text-[#FDF2F6] flex items-center gap-2 truncate">
              <span>@{profile.username}</span>
              {profile.isPrivate && <Lock className="w-4 h-4 text-[#9A7D89]" />}
            </h1>

            {isOwn ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setEditOpen(true)}
                  className="px-4 py-2 rounded-xl bg-[#FDF0F5] dark:bg-[#331A26] hover:bg-[#FADCE8] dark:hover:bg-[#462133] text-[#24161D] dark:text-[#FDF2F6] text-xs font-semibold cursor-pointer min-h-[38px]"
                >
                  Edit profile
                </button>
                <button
                  onClick={onOpenSettings}
                  aria-label="Settings"
                  className="min-w-[38px] min-h-[38px] rounded-xl border border-[#F2DFE6] dark:border-[#3A2430] flex items-center justify-center text-[#6B515C] dark:text-[#CFAEB9] hover:text-[#E83E79] cursor-pointer"
                >
                  <Settings className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onToggleFollow(profile.uid)}
                  className={`px-5 py-2 rounded-xl text-xs font-semibold cursor-pointer min-h-[38px] transition-colors ${
                    isFollowing
                      ? 'bg-[#FDF0F5] dark:bg-[#331A26] text-[#24161D] dark:text-[#FDF2F6]'
                      : 'bg-[#E83E79] hover:bg-[#C92862] text-white'
                  }`}
                >
                  {isFollowing ? 'Following' : 'Follow'}
                </button>
                <button
                  onClick={() => onMessageUser(profile)}
                  className="px-4 py-2 rounded-xl border border-[#F2DFE6] dark:border-[#3A2430] bg-white dark:bg-[#191015] text-[#24161D] dark:text-[#FDF2F6] text-xs font-semibold hover:bg-[#FFF5F9] dark:hover:bg-[#261720] cursor-pointer min-h-[38px]"
                >
                  Message
                </button>
              </div>
            )}
          </div>

          {/* Desktop stats */}
          <div className="hidden sm:flex items-center gap-8 tabular-nums text-sm">
            <div>
              <span className="font-bold text-[#24161D] dark:text-[#FDF2F6] mr-1">
                {formatCompactCount(posts.length || profile.postsCount)}
              </span>
              <span className="text-[#6B515C] dark:text-[#B996A4]">posts</span>
            </div>
            <button
              onClick={() => void openFollowModal('followers')}
              className="hover:text-[#E83E79] cursor-pointer"
            >
              <span className="font-bold text-[#24161D] dark:text-[#FDF2F6] mr-1">
                {formatCompactCount(profile.followersCount)}
              </span>
              <span className="text-[#6B515C] dark:text-[#B996A4]">followers</span>
            </button>
            <button
              onClick={() => void openFollowModal('following')}
              className="hover:text-[#E83E79] cursor-pointer"
            >
              <span className="font-bold text-[#24161D] dark:text-[#FDF2F6] mr-1">
                {formatCompactCount(profile.followingCount)}
              </span>
              <span className="text-[#6B515C] dark:text-[#B996A4]">following</span>
            </button>
          </div>

          <div className="space-y-1">
            <p className="text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6]">
              {profile.displayName}
            </p>
            {profile.bio && (
              <p className="text-sm text-[#4B353F] dark:text-[#DEC2CD] whitespace-pre-line break-words max-w-lg">
                {profile.bio}
              </p>
            )}
            {profile.website && (
              <a
                href={profile.website.startsWith('http') ? profile.website : `https://${profile.website}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E83E79] hover:underline pt-1"
              >
                <LinkIcon className="w-3.5 h-3.5" />
                <span className="truncate max-w-xs">{profile.website}</span>
              </a>
            )}
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="flex items-center justify-center gap-2 sm:gap-8 mb-6 pt-2">
        {[
          { id: 'posts' as const, label: 'Posts', icon: Grid3x3 },
          { id: 'reels' as const, label: 'Reels', icon: Film },
          ...(isOwn ? [{ id: 'saved' as const, label: 'Saved', icon: Bookmark }] : []),
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer min-h-[44px] ${
                active
                  ? 'border-[#E83E79] text-[#E83E79]'
                  : 'border-transparent text-[#6B515C] dark:text-[#B996A4] hover:text-[#24161D] dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Grid */}
      {gridItems.length === 0 ? (
        <div className="py-16 text-center bg-white dark:bg-[#191015] border border-[#F2DFE6] dark:border-[#34212C] rounded-3xl">
          <p className="font-display text-lg font-bold text-[#24161D] dark:text-[#FDF2F6] mb-1">
            {tab === 'saved' ? 'No saved posts' : tab === 'reels' ? 'No reels yet' : 'No posts yet'}
          </p>
          <p className="text-sm text-[#6B515C] dark:text-[#B996A4] mb-5">
            {tab === 'saved'
              ? 'Tap the bookmark icon on any post to save it here.'
              : isOwn
                ? 'Share your first photo or reel with the community.'
                : `@${profile.username} has not shared anything here yet.`}
          </p>
          {isOwn && tab !== 'saved' && (
            <button
              onClick={onOpenCreate}
              className="px-5 py-2.5 rounded-xl bg-[#E83E79] hover:bg-[#C92862] text-white text-xs font-semibold cursor-pointer min-h-[40px]"
            >
              Create first {tab === 'reels' ? 'reel' : 'post'}
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
          {gridItems.map((post) => (
            <button
              key={post.id}
              onClick={() => onOpenPost(post)}
              className={`group relative overflow-hidden rounded-lg sm:rounded-2xl bg-[#FDF0F5] dark:bg-[#24161D] cursor-pointer ${
                tab === 'reels' ? 'aspect-[9/14]' : 'aspect-square'
              }`}
            >
              <SafeImage
                src={post.thumbnailUrl || post.mediaUrl}
                alt={post.caption || post.category}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              {post.type === 'reel' && (
                <span className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/50 backdrop-blur-sm text-white flex items-center justify-center">
                  <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                </span>
              )}
              <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity hidden sm:flex items-center justify-center gap-5 text-white text-sm font-semibold tabular-nums">
                <span className="flex items-center gap-1.5">
                  <Heart className="w-4 h-4 fill-white" />
                  {formatCompactCount(post.likesCount)}
                </span>
                <span className="flex items-center gap-1.5">
                  <MessageCircle className="w-4 h-4 fill-white" />
                  {formatCompactCount(post.commentsCount)}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Followers / Following Modal */}
      {followModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setFollowModal(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-[#191015] border border-[#F2DFE6] dark:border-[#34212C] rounded-3xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#F2DFE6] dark:border-[#34212C] flex items-center justify-between">
              <h3 className="font-display text-base font-bold capitalize text-[#24161D] dark:text-[#FDF2F6]">
                {followModal}
              </h3>
              <button
                onClick={() => setFollowModal(null)}
                aria-label="Close"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#6B515C] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-4 space-y-2">
              {loadingList ? (
                <p className="text-sm text-[#9A7D89] py-8 text-center">Loading...</p>
              ) : followList.length === 0 ? (
                <p className="text-sm text-[#9A7D89] py-8 text-center">
                  No {followModal} yet.
                </p>
              ) : (
                followList.map((edge) => {
                  const uid = followModal === 'followers' ? edge.followerUid : edge.targetUid;
                  const uname =
                    followModal === 'followers' ? edge.followerUsername : edge.targetUsername;
                  const dname =
                    followModal === 'followers' ? edge.followerDisplayName : edge.targetDisplayName;
                  const photo =
                    followModal === 'followers' ? edge.followerPhotoURL : edge.targetPhotoURL;
                  const isMe = uid === currentUser.uid;
                  const amFollowing = followingIds.has(uid);

                  return (
                    <div key={uid} className="flex items-center justify-between gap-3 py-1.5">
                      <button
                        onClick={() => {
                          setFollowModal(null);
                          onOpenProfile(uid);
                        }}
                        className="flex items-center gap-3 min-w-0 text-left cursor-pointer flex-1"
                      >
                        <SafeImage
                          src={photo}
                          alt={dname}
                          fallbackLabel={dname}
                          isAvatar
                          className="w-10 h-10 rounded-full object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6] truncate">
                            {dname}
                          </p>
                          <p className="text-xs text-[#6B515C] dark:text-[#B996A4] truncate">
                            @{uname}
                          </p>
                        </div>
                      </button>
                      {!isMe && (
                        <button
                          onClick={() => onToggleFollow(uid)}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer min-h-[34px] ${
                            amFollowing
                              ? 'bg-[#FDF0F5] dark:bg-[#331A26] text-[#6B515C] dark:text-[#E5C5D2]'
                              : 'bg-[#E83E79] hover:bg-[#C92862] text-white'
                          }`}
                        >
                          {amFollowing ? 'Following' : 'Follow'}
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Edit Profile Modal */}
      {editOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditOpen(false)}
        >
          <div
            className="w-full sm:max-w-md bg-white dark:bg-[#191015] border-t sm:border border-[#F2DFE6] dark:border-[#34212C] rounded-t-3xl sm:rounded-3xl overflow-hidden pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#F2DFE6] dark:border-[#34212C] flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#24161D] dark:text-[#FDF2F6]">
                Edit profile
              </h3>
              <button
                onClick={() => setEditOpen(false)}
                aria-label="Close"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#6B515C] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProfile} className="p-5 space-y-4">
              <div className="flex items-center gap-4">
                <SafeImage
                  src={photoURL}
                  alt={displayName}
                  fallbackLabel={displayName}
                  isAvatar
                  className="w-16 h-16 rounded-full object-cover border border-[#F2DFE6] dark:border-[#3B2632] shrink-0"
                />
                <div>
                  <input
                    ref={avatarRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingAvatar}
                    onClick={() => avatarRef.current?.click()}
                    className="px-3.5 py-2 rounded-xl bg-[#FDF0F5] dark:bg-[#331A26] text-[#E83E79] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingAvatar ? 'Uploading...' : 'Change photo'}</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#6B515C] dark:text-[#B996A4] mb-1">
                  Display name
                </label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={NINU_LIMITS.DISPLAY_NAME_MAX}
                  className="w-full h-11 rounded-xl bg-[#FFF5F9] dark:bg-[#261720] border border-[#F2DFE6] dark:border-[#3A2430] px-3.5 text-sm text-[#24161D] dark:text-[#FDF2F6] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#6B515C] dark:text-[#B996A4] mb-1">
                  Username
                </label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  maxLength={NINU_LIMITS.USERNAME_MAX}
                  className="w-full h-11 rounded-xl bg-[#FFF5F9] dark:bg-[#261720] border border-[#F2DFE6] dark:border-[#3A2430] px-3.5 text-sm text-[#24161D] dark:text-[#FDF2F6] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#6B515C] dark:text-[#B996A4] mb-1">
                  Bio
                </label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  maxLength={NINU_LIMITS.BIO_MAX}
                  className="w-full rounded-xl bg-[#FFF5F9] dark:bg-[#261720] border border-[#F2DFE6] dark:border-[#3A2430] px-3.5 py-2.5 text-sm text-[#24161D] dark:text-[#FDF2F6] focus:outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#6B515C] dark:text-[#B996A4] mb-1">
                  Website
                </label>
                <input
                  type="text"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  maxLength={NINU_LIMITS.WEBSITE_MAX}
                  placeholder="https://..."
                  className="w-full h-11 rounded-xl bg-[#FFF5F9] dark:bg-[#261720] border border-[#F2DFE6] dark:border-[#3A2430] px-3.5 text-sm text-[#24161D] dark:text-[#FDF2F6] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full h-12 rounded-2xl bg-[#E83E79] hover:bg-[#C92862] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save changes'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
