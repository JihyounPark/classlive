import { useSyncExternalStore } from 'react';

function subscribe(onChange: () => void) {
  addEventListener('online', onChange);
  addEventListener('offline', onChange);
  return () => {
    removeEventListener('online', onChange);
    removeEventListener('offline', onChange);
  };
}

/** 기기가 인터넷에 연결되어 있는지. 와이파이는 잡혔지만 인터넷이 안 되는 것은 알지 못한다. */
export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine);
