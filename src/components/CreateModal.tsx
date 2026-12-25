import { useRef, useState } from 'react';
import {
  Film,
  Image as ImageIcon,
  Link2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import { createPost, createStory, uploadMediaFile } from '../lib/ninuService';
import {
  GENERATED_MEDIA,
  NINU_LIMITS,
  POST_CATEGORIES,
  type AspectRatioType,
  type MediaType,
  type PostCategory,
  type StoryBackdrop,
  type UserProfile,
} from '../types/ninu';
import { STORY_BACKDROPS } from './StoriesTray';
import { SafeImage } from './SafeImage';

type CreateMode = 'post' | 'reel' | 'story';

interface CreateModalProps {
  currentUser: UserProfile;
  initialMode?: CreateMode;
  onClose: () => void;
  onCreated: (mode: CreateMode) => void;
  onToast: (msg: string) => void;
}

const PRESET_IMAGES = [
  { label: 'Cafe', url: GENERATED_MEDIA.cafe, aspect: 'square' as AspectRatioType },
  { label: 'Style', url: GENERATED_MEDIA.streetwear, aspect: 'portrait' as AspectRatioType },
  { label: 'Studio', url: GENERATED_MEDIA.studio, aspect: 'landscape' as AspectRatioType },
  { label: 'Sunset', url: GENERATED_MEDIA.sunset, aspect: 'vertical' as AspectRatioType },
];

export function CreateModal({
  currentUser,
  initialMode = 'post',
  onClose,
  onCreated,
  onToast,
}: CreateModalProps) {
  const [mode, setMode] = useState<CreateMode>(initialMode);
  const [mediaType, setMediaType] = useState<MediaType>('image');
  const [storyKind, setStoryKind] = useState<'media' | 'text'>('media');
  const [mediaUrl, setMediaUrl] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<AspectRatioType>(
    initialMode === 'reel' ? 'vertical' : 'square',
  );
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState<PostCategory>('Lifestyle');
  const [audioTitle, setAudioTitle] = useState('');
  const [backdrop, setBackdrop] = useState<StoryBackdrop>('rose');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    const isVideo = file.type.startsWith('video/');
    if (!isVideo && !file.type.startsWith('image/')) {
      setError('Please choose an image or video file.');
      return;
    }
    if (file.size > 40 * 1024 * 1024) {
      setError('Please select a file smaller than 40 MB.');
      return;
    }
    setUploading(true);
    setProgress(5);
    try {
      const folder = mode === 'story' ? 'stories' : 'posts';
      const downloadUrl = await uploadMediaFile(currentUser.uid, file, folder, (p) =>
        setProgress(p),
      );
      setMediaUrl(downloadUrl);
      setMediaType(isVideo ? 'video' : 'image');
      if (isVideo || mode === 'reel') setAspectRatio('vertical');
      onToast('Media uploaded securely');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Storage upload failed. You can paste a direct HTTPS media URL or choose a sample visual below.';
      setError(
        msg.includes('permission') || msg.includes('unauthorized')
          ? 'Firebase Storage rules have not allowed uploads yet. Enable Storage rules in Firebase Console or paste a direct HTTPS media URL / choose a starter visual below.'
          : msg,
      );
      setShowUrlInput(true);
    } finally {
      setUploading(false);
      setProgress(0);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleApplyUrl = () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (!/^https?:\/\//i.test(trimmed) && !trimmed.startsWith('/src/assets/')) {
      setError('Please enter a valid http(s) image or video URL.');
      return;
    }
    setError('');
    setMediaUrl(trimmed);
    setMediaType(/\.(mp4|webm|mov)(\?|$)/i.test(trimmed) ? 'video' : 'image');
    setShowUrlInput(false);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'story') {
      if (storyKind === 'media' && !mediaUrl) {
        setError('Add an image, video, or switch to a text story.');
        return;
      }
      if (storyKind === 'text' && !caption.trim()) {
        setError('Write something for your story.');
        return;
      }
      setPublishing(true);
      try {
        await createStory(currentUser, {
          mediaType: storyKind === 'text' ? 'text' : mediaType,
          mediaUrl: storyKind === 'text' ? '' : mediaUrl,
          caption: caption.trim(),
          backdrop,
        });
        onToast('Story shared for 24 hours');
        onCreated('story');
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not publish story.');
      } finally {
        setPublishing(false);
      }
      return;
    }

    if (!mediaUrl) {
      setError('Please upload a photo or video, paste a media URL, or pick a preset.');
      return;
    }

    setPublishing(true);
    try {
      await createPost(currentUser, {
        type: mode === 'reel' ? 'reel' : 'photo',
        mediaType,
        mediaUrl,
        aspectRatio: mode === 'reel' ? 'vertical' : aspectRatio,
        caption: caption.trim(),
        location: location.trim(),
        category,
        audioTitle: mode === 'reel' ? audioTitle.trim() : '',
      });
      onToast(mode === 'reel' ? 'Reel published' : 'Post published');
      onCreated(mode);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not publish.');
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Create new content"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[92vh] bg-white dark:bg-[#191015] border-t sm:border border-[#F2DFE6] dark:border-[#34212C] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 bg-[#E8D2DB] dark:bg-[#49303C] rounded-full mx-auto mt-3 sm:hidden" />

        {/* Header */}
        <div className="px-5 py-4 border-b border-[#F2DFE6] dark:border-[#34212C] flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-[#24161D] dark:text-[#FDF2F6]">
            Create
          </h2>
          <button
            onClick={onClose}
            aria-label="Close create dialog"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center text-[#6B515C] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Segmented Control */}
        <div className="px-5 pt-4">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[#FFF5F9] dark:bg-[#24161D] border border-[#F2DFE6] dark:border-[#3A2430]">
            {[
              { id: 'post' as const, label: 'Post', icon: ImageIcon },
              { id: 'reel' as const, label: 'Reel', icon: Film },
              { id: 'story' as const, label: 'Story', icon: Type },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = mode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setMode(tab.id);
                    if (tab.id === 'reel') setAspectRatio('vertical');
                    setError('');
                  }}
                  className={`h-10 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#E83E79] text-white'
                      : 'text-[#6B515C] dark:text-[#CFAEB9] hover:text-[#24161D] dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handlePublish} className="flex-1 overflow-y-auto p-5 space-y-4 pb-safe">
          {mode === 'story' && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStoryKind('media')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                  storyKind === 'media'
                    ? 'bg-[#FDF0F5] dark:bg-[#331A26] text-[#E83E79]'
                    : 'text-[#6B515C] dark:text-[#B996A4]'
                }`}
              >
                Photo / Video
              </button>
              <button
                type="button"
                onClick={() => setStoryKind('text')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                  storyKind === 'text'
                    ? 'bg-[#FDF0F5] dark:bg-[#331A26] text-[#E83E79]'
                    : 'text-[#6B515C] dark:text-[#B996A4]'
                }`}
              >
                Text Card
              </button>
            </div>
          )}

          {/* Story Text Backdrop Preview */}
          {mode === 'story' && storyKind === 'text' ? (
            <div className="space-y-3">
              <div
                className={`h-56 rounded-2xl bg-gradient-to-br ${STORY_BACKDROPS[backdrop]} flex items-center justify-center p-6`}
              >
                <p
                  className={`font-display text-2xl font-bold text-center break-words ${
                    backdrop === 'blush' || backdrop === 'pearl'
                      ? 'text-[#24161D]'
                      : 'text-white'
                  }`}
                >
                  {caption || 'Type your story note...'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {(['rose', 'blush', 'petal', 'berry', 'pearl'] as StoryBackdrop[]).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBackdrop(b)}
                    aria-label={`${b} backdrop`}
                    className={`w-9 h-9 rounded-full bg-gradient-to-br ${STORY_BACKDROPS[b]} border-2 cursor-pointer ${
                      backdrop === b ? 'border-[#24161D] dark:border-white scale-110' : 'border-[#F2DFE6]'
                    }`}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <input
                ref={fileRef}
                type="file"
                accept="image/*,video/*"
                onChange={handleFileChange}
                className="hidden"
              />

              {mediaUrl ? (
                <div className="relative rounded-2xl overflow-hidden bg-[#140D11] border border-[#F2DFE6] dark:border-[#34212C] max-h-72 flex items-center justify-center">
                  {mediaType === 'video' ? (
                    <video src={mediaUrl} controls className="max-h-72 w-full object-contain" />
                  ) : (
                    <SafeImage
                      src={mediaUrl}
                      alt="Upload preview"
                      className="max-h-72 w-full object-cover"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => setMediaUrl('')}
                    aria-label="Remove media"
                    className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="border-2 border-dashed border-[#EBCBD7] dark:border-[#49303C] rounded-2xl p-6 text-center bg-[#FFF9FB] dark:bg-[#22151C]">
                  <Upload className="w-7 h-7 text-[#E83E79] mx-auto mb-2" />
                  <p className="text-sm font-semibold text-[#24161D] dark:text-[#FDF2F6] mb-1">
                    {uploading ? `Uploading ${progress}%...` : 'Upload photo or video'}
                  </p>
                  <p className="text-xs text-[#6B515C] dark:text-[#B996A4] mb-4">
                    Stored securely in Firebase Storage (JPG, PNG, MP4, WebM)
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => fileRef.current?.click()}
                      className="px-4 py-2 rounded-xl bg-[#E83E79] hover:bg-[#C92862] text-white text-xs font-semibold cursor-pointer min-h-[38px]"
                    >
                      Choose file
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowUrlInput((s) => !s)}
                      className="px-4 py-2 rounded-xl border border-[#F2DFE6] dark:border-[#3A2430] bg-white dark:bg-[#191015] text-[#24161D] dark:text-[#FDF2F6] text-xs font-semibold flex items-center gap-1.5 cursor-pointer min-h-[38px]"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>Paste URL</span>
                    </button>
                  </div>
                </div>
              )}

              {showUrlInput && !mediaUrl && (
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://example.com/photo.jpg"
                    className="flex-1 h-10 px-3.5 rounded-xl bg-[#FFF5F9] dark:bg-[#261720] border border-[#F2DFE6] dark:border-[#3A2430] text-sm text-[#24161D] dark:text-[#FDF2F6] placeholder:text-[#9A7D89] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleApplyUrl}
                    className="h-10 px-4 rounded-xl bg-[#E83E79] text-white text-xs font-semibold cursor-pointer"
                  >
                    Use
                  </button>
                </div>
              )}

              {!mediaUrl && (
                <div>
                  <p className="text-[11px] font-medium text-[#6B515C] dark:text-[#B996A4] mb-2">
                    Quick gallery presets
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {PRESET_IMAGES.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setMediaUrl(preset.url);
                          setMediaType('image');
                          setAspectRatio(mode === 'reel' ? 'vertical' : preset.aspect);
                        }}
                        className="relative aspect-square rounded-xl overflow-hidden border border-[#F2DFE6] dark:border-[#3A2430] hover:border-[#E83E79] cursor-pointer group"
                      >
                        <SafeImage
                          src={preset.url}
                          alt={preset.label}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute inset-x-0 bottom-0 bg-black/50 text-white text-[10px] py-0.5 text-center">
                          {preset.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Caption */}
          <div>
            <label className="block text-xs font-semibold text-[#6B515C] dark:text-[#B996A4] mb-1.5">
              {mode === 'story' ? 'Story caption' : 'Caption'}
            </label>
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              rows={3}
              maxLength={mode === 'story' ? NINU_LIMITS.STORY_CAPTION_MAX : NINU_LIMITS.CAPTION_MAX}
              placeholder={
                mode === 'story' ? 'Add a quick note...' : 'Write a caption, add #tags...'
              }
              className="w-full rounded-2xl bg-[#FFF5F9] dark:bg-[#261720] border border-[#F2DFE6] dark:border-[#3A2430] px-4 py-3 text-sm text-[#24161D] dark:text-[#FDF2F6] placeholder:text-[#9A7D89] focus:outline-none focus:ring-2 focus:ring-[#E83E79]/35 resize-none"
            />
          </div>

          {mode !== 'story' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#6B515C] dark:text-[#B996A4] mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as PostCategory)}
                  className="w-full h-11 rounded-xl bg-[#FFF5F9] dark:bg-[#261720] border border-[#F2DFE6] dark:border-[#3A2430] px-3 text-sm text-[#24161D] dark:text-[#FDF2F6] focus:outline-none"
                >
                  {POST_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#6B515C] dark:text-[#B996A4] mb-1.5">
                  Location
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  maxLength={NINU_LIMITS.LOCATION_MAX}
                  placeholder="Optional place"
                  className="w-full h-11 rounded-xl bg-[#FFF5F9] dark:bg-[#261720] border border-[#F2DFE6] dark:border-[#3A2430] px-3.5 text-sm text-[#24161D] dark:text-[#FDF2F6] placeholder:text-[#9A7D89] focus:outline-none"
                />
              </div>
            </div>
          )}

          {mode === 'reel' && (
            <div>
              <label className="block text-xs font-semibold text-[#6B515C] dark:text-[#B996A4] mb-1.5">
                Audio title
              </label>
              <input
                type="text"
                value={audioTitle}
                onChange={(e) => setAudioTitle(e.target.value)}
                maxLength={NINU_LIMITS.AUDIO_MAX}
                placeholder="Original Audio"
                className="w-full h-11 rounded-xl bg-[#FFF5F9] dark:bg-[#261720] border border-[#F2DFE6] dark:border-[#3A2430] px-3.5 text-sm text-[#24161D] dark:text-[#FDF2F6] placeholder:text-[#9A7D89] focus:outline-none"
              />
            </div>
          )}

          {error && (
            <p className="text-xs text-[#C92862] dark:text-[#FF85B3] bg-[#FDF0F5] dark:bg-[#3A1E2B] px-3.5 py-2.5 rounded-xl border border-[#F2DFE6] dark:border-[#552A3E]">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={publishing || uploading}
            className="w-full h-12 rounded-2xl bg-[#E83E79] hover:bg-[#C92862] text-white text-sm font-semibold cursor-pointer disabled:opacity-60 transition-colors"
          >
            {publishing
              ? 'Publishing...'
              : mode === 'story'
                ? 'Share to Story'
                : mode === 'reel'
                  ? 'Publish Reel'
                  : 'Publish Post'}
          </button>
        </form>
      </div>
    </div>
  );
}
