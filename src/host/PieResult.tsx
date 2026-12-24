import { motion } from 'motion/react';
import { CorrectBadge } from '../ui/CorrectBadge';
import { pieSlices, slicePath } from './pie';
import type { TallyRow } from './tally';
import { t } from '../i18n';

// 색을 구분하기 어려운 사람도 이웃 조각을 가를 수 있게 순서를 정해 검사한 색. 번호를 함께 적는다.
const COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17'];
export const color = (index: number) => COLORS[index % COLORS.length];
const RADIUS = 100;

/** 원그래프만. className으로 크기를 정한다. */
export function Pie({ rows, className }: { rows: TallyRow[]; className: string }) {
  const slices = pieSlices(rows);
  return (
    <motion.svg
      viewBox="-102 -102 204 204"
      role="img"
      aria-label={t('원그래프')}
      className={`aspect-square shrink-0 ${className}`}
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      {slices.length === 0 && <circle r={RADIUS} className="fill-track" />}
      {slices.map((slice) => {
        const whole = slice.end - slice.start === 1;
        const style = { fill: color(slice.index) };
        return whole ? (
          <circle key={slice.index} r={RADIUS} style={style} />
        ) : (
          <path
            key={slice.index}
            d={slicePath(slice, RADIUS)}
            style={style}
            className="stroke-page"
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
        );
      })}
      {slices.map((slice) => {
        // 좁은 조각에는 번호를 넣지 않는다. 옆 목록에 인원이 있다.
        if (slice.end - slice.start < 0.06) return null;
        const angle = (slice.start + slice.end) * Math.PI;
        const distance = slice.end - slice.start === 1 ? 0 : RADIUS * 0.64;
        return (
          <g
            key={slice.index}
            aria-hidden
            transform={`translate(${distance * Math.sin(angle)} ${-distance * Math.cos(angle)})`}
          >
            <circle r={13} className="fill-surface" />
            <text textAnchor="middle" dominantBaseline="central" fontSize={16} className="fill-ink font-bold">
              {slice.index + 1}
            </text>
          </g>
        );
      })}
    </motion.svg>
  );
}

export function PieResult({ rows, correct }: { rows: TallyRow[]; correct: number | null }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8 @3xl:flex-row @3xl:gap-16">
      <Pie rows={rows} className="w-full max-w-72 @3xl:w-[min(34cqw,46vh)] @3xl:max-w-none" />

      <ol className="grid w-full max-w-3xl gap-[clamp(0.75rem,2.4vh,1.75rem)]">
        {rows.map((row, index) => (
          <li key={index} className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span
              className="grid size-10 shrink-0 place-items-center rounded-xl border-4 bg-surface text-2xl font-bold tabular-nums"
              style={{ borderColor: color(index) }}
            >
              {index + 1}
            </span>
            <p className="min-w-0 flex-1 text-2xl leading-tight font-semibold">
              {row.label}
              {index === correct && <CorrectBadge />}
            </p>
            <p className="ml-auto flex shrink-0 items-baseline whitespace-nowrap tabular-nums">
              <span className="text-3xl font-bold">{t('{1}명', row.count)}</span>
              <span className="w-20 text-right text-[1.625rem] text-ink-soft">{row.percent}%</span>
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}
