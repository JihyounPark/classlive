import { useSyncExternalStore } from 'react';

/** 화면이 조건에 맞는지. 창 크기를 바꾸면 따라 바뀐다. */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = matchMedia(query);
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    },
    () => matchMedia(query).matches,
  );
}

/** 목록과 내용을 나란히 놓을 만큼 넓은 PC 화면 */
export const useWide = () => useMedia('(min-width: 1024px)');
