import { useMemo, useState } from 'react';
import { Heart, MessageCircle, Play, Search, X } from 'lucide-react';
import {
  formatCompactCount,
  POST_CATEGORIES,
  type Post,
  type UserProfile,
} from '../types/ninu';
import { SafeImage } from './SafeImage';

interface ExploreViewProps {
  posts: Post[];
  users: UserProfile[];
  currentUser: UserProfile;
  followingIds: Set<string>;
  onOpenPost: (post: Post) => void;
  onOpenProfile: (uid: string) => void;
  onToggleFollow: (uid: string) => void;
}

type ExploreFilter = 'All' | 'Reels' | (typeof POST_CATEGORIES)[number];

export function ExploreView({
  posts,
  users,
  currentUser,
  followingIds,
  onOpenPost,
  onOpenProfile,
  onToggleFollow,
}: ExploreViewProps) {
  const [queryText, setQueryText] = useState('');
  const [filter, setFilter] = useState<ExploreFilter>('All');

  const q = queryText.trim().toLowerCase();

  const matchingUsers = useMemo(() => {
    if (!q) return users.filter((u) => u.uid !== currentUser.uid).slice(0, 6);
    return users
      .filter(
        (u) =>
          u.username.toLowerCase().includes(q) ||
          u.displayName.toLowerCase().includes(q) ||
          u.bio.toLowerCase().includes(q),
      )
      .slice(0, 12);
  }, [users, currentUser.uid, q]);

  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      if (filter === 'Reels' && p.type !== 'reel') return false;
      if (filter !== 'All' && filter !== 'Reels' && p.category !== filter) return false;
      if (!q) return true;
      return (
        p.caption.toLowerCase().includes(q) ||
        p.authorUsername.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [posts, filter, q]);

  const filters: ExploreFilter[] = ['All', 'Reels', ...POST_CATEGORIES];

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 space-y-6 pb-24 md:pb-10">
      {/* Search Bar */}
      <div className="relative">
        <Search className="w-5 h-5 text-[#9A7D89] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          placeholder="Search people, captions, locations, or #tags..."
          className="w-full h-12 pl-12 pr-10 rounded-2xl bg-[#FFF5F9] dark:bg-[#24161D] border border-[#F2DFE6] dark:border-[#3A2430] text-sm text-[#24161D] dark:text-[#FDF2F6] placeholder:text-[#9A7D89] focus:outline-none focus:ring-2 focus:ring-[#E83E79]/35"
        />
        {queryText && (
          <button
            onClick={() => setQueryText('')}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-[#9A7D89] hover:text-[#24161D] dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Matching People */}
      {matchingUsers.length > 0 && (
        <section>
          <h2 className="text-xs font-semibold text-[#6B515C] dark:text-[#B996A4] mb-3">
            {q ? 'People' : 'Discover people'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {matchingUsers.map((user) => {
              const isOwn = user.uid === currentUser.uid;
              const isFollowing = followingIds.has(user.uid);
              return (
                <div
                  key={user.uid}
                  className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-white dark:bg-[#191015] border border-[#F2DFE6] dark:border-[#34212C]"
                >
                  <button
                    onClick={() => onOpenProfile(user.uid)}
                    className="flex items-center gap-3 min-w-0 text-left cursor-pointer flex-1"
                  >
                    <SafeImage
                      src={user.photoURL}
                      alt={user.displayName}
                      fallbackLabel={user.displayName}
                      isAvatar
                      className="w-11 h-11 rounded-full object-cover shrink-0 border border-[#F2DFE6] dark:border-[#3B2632]"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6] truncate">
                        {user.displayName}
                      </p>
                      <p className="text-xs text-[#6B515C] dark:text-[#B996A4] truncate">
                        @{user.username}
                      </p>
                    </div>
                  </button>
                  {!isOwn && (
                    <button
                      onClick={() => onToggleFollow(user.uid)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 cursor-pointer min-h-[36px] transition-colors ${
                        isFollowing
                          ? 'bg-[#FDF0F5] dark:bg-[#331A26] text-[#6B515C] dark:text-[#E5C5D2]'
                          : 'bg-[#E83E79] hover:bg-[#C92862] text-white'
                      }`}
                    >
                      {isFollowing ? 'Following' : 'Follow'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Interactive Category Filters */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {filters.map((cat) => {
          const active = filter === cat;
          return (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors min-h-[38px] ${
                active
                  ? 'bg-[#E83E79] text-white'
                  : 'bg-[#FFF5F9] dark:bg-[#24161D] text-[#6B515C] dark:text-[#CFAEB9] border border-[#F2DFE6] dark:border-[#3A2430] hover:text-[#E83E79]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* 3-Column Mosaic Grid */}
      {filteredPosts.length === 0 ? (
        <div className="py-16 text-center bg-white dark:bg-[#191015] border border-[#F2DFE6] dark:border-[#34212C] rounded-3xl">
          <p className="font-display text-lg font-bold text-[#24161D] dark:text-[#FDF2F6] mb-1">
            No matching posts
          </p>
          <p className="text-sm text-[#6B515C] dark:text-[#B996A4]">
            Try another keyword or clear your category filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
          {filteredPosts.map((post) => (
            <button
              key={post.id}
              onClick={() => onOpenPost(post)}
              className="group relative aspect-square bg-[#FDF0F5] dark:bg-[#24161D] rounded-lg sm:rounded-2xl overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E83E79]"
            >
              <SafeImage
                src={post.thumbnailUrl || post.mediaUrl}
                alt={post.caption || post.category}
                fallbackLabel={post.category}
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
    </div>
  );
}
