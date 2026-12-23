import { useEffect } from 'react';

/** 수업 중에 노트북이나 휴대폰 화면이 저절로 꺼지지 않게 한다. 지원하지 않는 기기에서는 아무 일도 없다. */
export function useWakeLock() {
  useEffect(() => {
    if (!('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let done = false;
    // 다른 창을 보고 오면 풀려 있으므로 돌아올 때마다 다시 켠다.
    const keep = () => {
      if (document.hidden) return;
      navigator.wakeLock.request('screen').then(
        (next) => {
          if (done) void next.release();
          else lock = next;
        },
        () => {},
      );
    };
    keep();
    document.addEventListener('visibilitychange', keep);
    return () => {
      done = true;
      document.removeEventListener('visibilitychange', keep);
      void lock?.release();
    };
  }, []);
}
