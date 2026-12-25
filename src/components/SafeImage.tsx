import { useState } from 'react';
import { ImageOff } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  isAvatar?: boolean;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  isAvatar = false,
}: SafeImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const initial = (fallbackLabel || alt || 'N').trim().charAt(0).toUpperCase();
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#FDE7F0] via-[#FCEEF4] to-[#F7D1E2] text-[#A62F5B] dark:from-[#3A1E2B] dark:via-[#2C1721] dark:to-[#462133] dark:text-[#F8BBD3] ${className}`}
        role="img"
        aria-label={alt}
      >
        {isAvatar ? (
          <span className="font-display font-bold text-sm select-none">{initial}</span>
        ) : (
          <div className="flex flex-col items-center gap-1.5 px-4 text-center">
            <ImageOff className="w-6 h-6 opacity-70" />
            <span className="text-xs font-medium opacity-80 truncate max-w-full">
              {fallbackLabel || 'NINU'}
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
