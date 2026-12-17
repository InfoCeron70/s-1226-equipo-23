import { useState } from 'react';

export interface UserAvatarProps {
  name: string;
  avatarUrl: string;
  size?: 'sm' | 'lg';
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  sm: 'h-9 w-9 text-xs',
  lg: 'h-20 w-20 text-xl',
};

export function UserAvatar({ name, avatarUrl, size = 'sm' }: UserAvatarProps) {
  const [hasError, setHasError] = useState(false);

  const initials = name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div
      className={[
        'shrink-0 overflow-hidden rounded-full border border-zinc-700 bg-zinc-900 ring-1 ring-cyan-400/25',
        SIZE_CLASSES[size],
      ].join(' ')}
    >
      {hasError || !avatarUrl ? (
        <div className="flex h-full w-full items-center justify-center font-semibold text-cyan-400">
          {initials}
        </div>
      ) : (
        <img
          src={avatarUrl}
          alt={name}
          onError={() => setHasError(true)}
          className="h-full w-full object-cover"
        />
      )}
    </div>
  );
}
