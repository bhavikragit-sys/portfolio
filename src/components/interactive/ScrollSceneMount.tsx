'use client';

import dynamic from 'next/dynamic';

const ScrollSceneCanvas = dynamic(
  () =>
    import('./ScrollSceneCanvas').then((mod) => mod.ScrollSceneCanvas),
  { ssr: false }
);

export function ScrollSceneMount() {
  return <ScrollSceneCanvas />;
}
