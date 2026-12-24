import type { RoomSettings } from './types';

/** 빠진 항목은 기본값으로 채운다. 브라우저에 기억한 설정을 읽을 때도 쓴다. */
export function parseSettings(data: unknown): RoomSettings {
  const settings = (typeof data === 'object' && data !== null ? data : {}) as Record<string, unknown>;
  return {
    once: settings.once === true,
    auto: settings.auto === true,
    reveal: settings.reveal !== false,
    stats: settings.stats === true,
    chart: settings.chart === 'pie' ? 'pie' : 'bar',
  };
}
