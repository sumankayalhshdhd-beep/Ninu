interface NinuLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

export function NinuLogo({ size = 'md', showWordmark = true, className = '' }: NinuLogoProps) {
  const iconDim = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-11 h-11' : 'w-8 h-8';
  const textSize =
    size === 'sm' ? 'text-xl' : size === 'lg' ? 'text-3xl' : 'text-2xl';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none whitespace-nowrap shrink-0 ${className}`}>
      <svg
        className={`${iconDim} shrink-0`}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ninuPetalGrad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F472A8" />
            <stop offset="55%" stopColor="#E83E79" />
            <stop offset="100%" stopColor="#C92862" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="36" height="36" rx="12" fill="url(#ninuPetalGrad)" />
        {/* Original abstract twin-petal monogram forming a stylized N */}
        <path
          d="M12.5 27.5V14.5C12.5 12.8431 14.5396 12.0548 15.6569 13.2804L24.3431 26.7196C25.4604 27.9452 27.5 27.1569 27.5 25.5V12.5"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="27.5" cy="12.5" r="2.2" fill="#FFD6E7" />
      </svg>
      {showWordmark && (
        <span className={`font-display font-bold tracking-tight text-[#24161D] dark:text-[#FDF2F6] ${textSize}`}>
          NINU
        </span>
      )}
    </span>
  );
}
