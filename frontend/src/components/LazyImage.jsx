// LazyImage.jsx — Native lazy + async decoding image with smooth fade-in
import { useState } from 'react';

export default function LazyImage({ className = '', alt = '', ...props }) {
  const [loaded, setLoaded] = useState(false);

  return (
    <img
      {...props}
      alt={alt}
      loading="lazy"
      decoding="async"
      onLoad={() => setLoaded(true)}
      className={`lazy-image${loaded ? ' is-loaded' : ''}${className ? ` ${className}` : ''}`}
    />
  );
}
