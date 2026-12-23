const KEY = 'classlive:reloaded-at';

/**
 * 사이트가 새로 배포되면 열어 둔 옛 화면이 찾는 파일이 사라진다. 그때 한 번 새로고침해 새 화면을 받는다.
 * 인터넷이 끊긴 것이면 새로고침해도 빈 화면만 나오므로 그대로 둔다.
 */
export function reloadOnUpdate() {
  addEventListener('vite:preloadError', () => {
    if (!navigator.onLine) return;
    try {
      if (Date.now() - Number(sessionStorage.getItem(KEY)) < 60_000) return;
      sessionStorage.setItem(KEY, String(Date.now()));
    } catch {
      // 기록하지 못하면 끝없이 새로고침할 수 있으므로 하지 않는다.
      return;
    }
    location.reload();
  });
}
