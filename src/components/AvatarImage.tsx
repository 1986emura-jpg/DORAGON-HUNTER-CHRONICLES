import React, { useState, useEffect } from 'react';
import { User } from 'lucide-react';

export function isSafeHttpUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 500) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

interface AvatarImageProps {
  src?: string | null;
  alt: string;
  sizeClass?: string;
  iconClass?: string;
  borderClass?: string;
  bgClass?: string;
  roundedClass?: string;
}

export const AvatarImage: React.FC<AvatarImageProps> = ({
  src,
  alt,
  sizeClass = 'w-9 h-9',
  iconClass = 'w-4 h-4 text-[#d6b66c]',
  borderClass = 'border border-[#c9a44c]/50',
  bgClass = 'bg-stone-950',
  roundedClass = 'rounded-full',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const valid = !failed && isSafeHttpUrl(src);

  return (
    <div
      className={`${sizeClass} ${roundedClass} ${borderClass} ${bgClass} overflow-hidden flex items-center justify-center shrink-0`}
    >
      {valid ? (
        <img
          src={src!.trim()}
          alt={alt}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <User className={iconClass} />
      )}
    </div>
  );
};
