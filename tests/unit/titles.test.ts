import { expect, test } from 'vitest';
import { findSameTitle } from '../../src/data/titles';

test('띄어쓰기와 대소문자만 다른 이름도 같은 기본틀 이름으로 본다', () => {
  const rooms = [
    { title: 'HTML 3주차', setId: '1' },
    { title: '', setId: '2' },
  ];
  expect(findSameTitle(rooms, ' html  3주차')?.setId).toBe('1');
  expect(findSameTitle(rooms, 'HTML 4주차')).toBeUndefined();
  // 자기 이름을 그대로 두거나 띄어쓰기만 고치는 것은 막지 않는다.
  expect(findSameTitle(rooms, 'HTML3주차', '1')).toBeUndefined();
  expect(findSameTitle(rooms, ' ')).toBeUndefined();
});
