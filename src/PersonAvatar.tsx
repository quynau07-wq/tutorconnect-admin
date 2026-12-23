import { useState } from 'react';

export function imageSource(value?: string | null) {
  const src = value?.trim();
  if (!src) return '';
  if (/^(data:image\/(png|jpe?g|gif|webp);base64,|https?:\/\/)/i.test(src)) return src;
  if (!/^[A-Za-z0-9+/=\s]+$/.test(src)) return '';
  const type = src.startsWith('iVBOR')
    ? 'png'
    : src.startsWith('R0lG')
    ? 'gif'
    : src.startsWith('UklGR')
    ? 'webp'
    : 'jpeg';
  return 'data:image/' + type + ';base64,' + src.replace(/\s/g, '');
}

export default function PersonAvatar({
  person,
}: {
  person: {
    displayName?: string;
    name?: string;
    email?: string;
    photoURL?: string | null;
    avatarBase64?: string | null;
    avatarUrl?: string | null;
  };
}) {
  const [failed, setFailed] = useState('');
  const src = imageSource(person.photoURL || person.avatarBase64 || person.avatarUrl);
  const name = person.displayName || person.name || person.email || '?';
  return (
    <span aria-hidden="true" className="person-avatar">
      {src && failed !== src ? (
        <img
          src={src}
          loading="lazy"
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailed(src)}
        />
      ) : (
        name
          .trim()
          .split(/\s+/)
          .slice(-2)
          .map(s => s[0])
          .join('')
          .toUpperCase()
      )}
    </span>
  );
}
