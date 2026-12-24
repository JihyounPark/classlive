/** 띄어쓰기나 대소문자만 다른 이름은 목록에서 구별하기 어려우므로 같은 이름으로 본다. */
const titleKey = (title: string) => title.normalize('NFC').replace(/\s+/g, '').toLowerCase();

/** 같은 이름의 다른 기본틀. setId는 이름을 바꾸는 중인 기본틀이다. */
export function findSameTitle<T extends { title: string; setId: string }>(
  rooms: T[],
  title: string,
  setId?: string,
): T | undefined {
  const key = titleKey(title);
  return key ? rooms.find((room) => room.setId !== setId && titleKey(room.title) === key) : undefined;
}
