import { expect, test } from 'vitest';
import { joinUrl } from '../../src/host/join-url';

test('GitHub Pages의 저장소 경로를 지켜 방 주소를 만든다', () => {
  const page = { origin: 'https://example.github.io', pathname: '/classlive/' };
  expect(joinUrl(page, '1234')).toBe('https://example.github.io/classlive/#/r/1234');
});
