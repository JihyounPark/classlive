/** 밀리초를 0:18처럼 적는다. 0:00은 시간이 다 됐을 때만 보인다. */
export function clockText(left: number): string {
  const seconds = Math.ceil(left / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

/** 풀이 시간을 30초, 1분 30초처럼 적는다. */
export function secondsText(seconds: number | null): string {
  if (seconds === null) return '제한 없음';
  const [minutes, rest] = [Math.floor(seconds / 60), seconds % 60];
  return [minutes && `${minutes}분`, rest && `${rest}초`].filter(Boolean).join(' ');
}
