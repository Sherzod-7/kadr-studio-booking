import { useState } from 'react';
import type { StudioPhoto } from '../data/studios';

const BASE = import.meta.env.BASE_URL;
const resolve = (src: string) => (/^https?:/.test(src) ? src : `${BASE}${src}`);

interface Props {
  image: StudioPhoto;
  alt: string;
  /** Birinchi ko‘rinadigan suratlar uchun true: darhol, yuqori ustuvorlik bilan yuklanadi. */
  priority?: boolean;
  sizes: string;
  className?: string;
}

/**
 * 4:3 joy oldindan ajratiladi (karta sakramaydi), surat kelguncha asosiy rang ko‘rinadi.
 * Higgsfield surati yuklanmasa, loyihadagi zaxira chizma ko‘rsatiladi.
 */
export function StudioImage({ image, alt, priority = false, sizes, className = '' }: Props) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const useFallback = failed && !!image.fallback;
  const src = useFallback ? resolve(image.fallback!) : resolve(image.src);
  const srcSet = !useFallback && image.srcSet ? image.srcSet.split(', ').map((p) => resolve(p)).join(', ') : undefined;
  return (
    <div className={`media ${loaded ? 'is-loaded' : ''} ${className}`} style={{ backgroundColor: image.color }}>
      <img
        key={src}
        src={src}
        srcSet={srcSet}
        sizes={sizes}
        width={1200}
        height={900}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => {
          if (!failed) {
            setFailed(true);
            setLoaded(false);
          }
        }}
        ref={(el) => {
          // keshdan darhol kelgan suratlar uchun
          if (el?.complete && el.naturalWidth > 0 && !loaded) setLoaded(true);
        }}
      />
    </div>
  );
}
