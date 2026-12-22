/** 이 브라우저에서 마지막으로 연 방 번호. 저장이 막힌 브라우저에서는 기억하지 않는다. */
const KEY = 'classlive:last-room';

export function readLastRoom(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function saveLastRoom(code: string) {
  try {
    localStorage.setItem(KEY, code);
  } catch {
    // 기억하지 못해도 방 번호를 넣어 다시 열 수 있다.
  }
}

export function forgetLastRoom(code: string) {
  try {
    if (localStorage.getItem(KEY) === code) localStorage.removeItem(KEY);
  } catch {
    // 남아 있어도 열면 없는 방이라고 알려 준다.
  }
}
