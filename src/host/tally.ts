import type { AnswerValue } from '../data';

export interface TallyRow {
  label: string;
  count: number;
  percent: number;
}

/** 보기마다 몇 명이 골랐는지 센다. 보기에 없는 값은 버린다. */
export function tallyChoices(options: string[], values: AnswerValue[]): TallyRow[] {
  const counts = options.map(() => 0);
  let total = 0;
  for (const value of values) {
    if (typeof value !== 'number' || counts[value] === undefined) continue;
    counts[value] += 1;
    total += 1;
  }
  return options.map((label, index) => {
    const count = counts[index] ?? 0;
    return { label, count, percent: total === 0 ? 0 : Math.round((count / total) * 100) };
  });
}
