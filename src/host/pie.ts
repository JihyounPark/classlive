import type { TallyRow } from './tally';

export interface PieSlice {
  /** 보기 번호 (0부터) */
  index: number;
  /** 12시 방향에서 시계 방향으로 잰 위치. 한 바퀴가 1 */
  start: number;
  end: number;
}

/** 고른 사람이 있는 보기만 조각으로 만든다. */
export function pieSlices(rows: TallyRow[]): PieSlice[] {
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  let used = 0;
  return rows.flatMap((row, index) => {
    if (row.count === 0) return [];
    const start = used / total;
    used += row.count;
    return [{ index, start, end: used / total }];
  });
}

const point = (turn: number, radius: number) => {
  const angle = turn * 2 * Math.PI;
  return `${(radius * Math.sin(angle)).toFixed(3)} ${(-radius * Math.cos(angle)).toFixed(3)}`;
};

/** 중심이 (0, 0)인 부채꼴. 한 바퀴를 다 채우는 조각은 원으로 따로 그려야 한다. */
export function slicePath({ start, end }: PieSlice, radius: number): string {
  const large = end - start > 0.5 ? 1 : 0;
  return `M0 0L${point(start, radius)}A${radius} ${radius} 0 ${large} 1 ${point(end, radius)}Z`;
}
