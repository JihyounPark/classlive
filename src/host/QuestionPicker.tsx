import { useState } from 'react';
import { Link } from 'react-router';
import type { Library } from '../data';
import { SECONDARY, SMALL } from './buttons';
import {
  listedQuestions,
  looseQuestions,
  move,
  toggleExtra,
  toggleGroup,
  toggleRow,
  type Picks,
} from './pick';
import { TYPE_NAMES } from './question-types';
import { TimeSelect } from './TimeSelect';

const ROW =
  'flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border-2 border-line bg-surface px-4 py-2 has-checked:border-accent has-checked:bg-accent-wash';
export const BOX = 'size-6 shrink-0 accent-accent';

/** 만들어 둔 그룹을 고르고, 그룹에 없는 문제를 하나씩 더한다. */
export function GroupPicker({
  library,
  picks,
  hidden = false,
  onChange,
}: {
  library: Library;
  picks: Picks;
  /** 화면을 공유 중이라 문제 내용을 가린다. */
  hidden?: boolean;
  onChange: (picks: Picks) => void;
}) {
  const { questions, groups } = library;
  const loose = looseQuestions(library, picks);
  if (questions.length === 0) {
    return (
      <div>
        <p className="text-lg text-ink-soft">아직 만들어 둔 문제가 없습니다.</p>
        <Link to="/host/questions" className={`${SECONDARY} mt-3 inline-flex items-center`}>
          문제 만들러 가기
        </Link>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 gap-2">
      {groups.map((group) => (
        <label key={group.id} className={ROW}>
          <input
            type="checkbox"
            className={BOX}
            disabled={group.questionIds.length === 0}
            checked={picks.groups.includes(group.id)}
            onChange={() => onChange(toggleGroup(library, picks, group))}
          />
          <span className="min-w-0 flex-1 text-lg leading-snug font-bold">{group.title}</span>
          <span className="shrink-0 text-base text-ink-soft">문제 {group.questionIds.length}개</span>
        </label>
      ))}
      {loose.length > 0 && (
        <details open={groups.length === 0 || undefined}>
          <summary className="min-h-12 cursor-pointer py-2 text-lg font-semibold text-accent-deep">
            그룹에 없는 문제도 넣기 ({loose.length}개)
          </summary>
          <div role="group" aria-label="그룹에 없는 문제" className="grid max-h-96 grid-cols-1 gap-2 overflow-y-auto p-1">
            {loose.map((question, index) => (
              <label key={question.id} className={ROW}>
                <input
                  type="checkbox"
                  className={BOX}
                  checked={picks.extras.includes(question.id)}
                  onChange={() => onChange(toggleExtra(library, picks, question.id))}
                />
                <span className="min-w-0 flex-1 text-lg leading-snug font-semibold">
                  {hidden ? `문제 ${index + 1} (내용 가림)` : question.text}
                </span>
                <span className="shrink-0 text-base text-ink-soft">{TYPE_NAMES[question.type]}</span>
              </label>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}

/** 낼 문제의 목록. 체크를 풀어도 자리에 남아 다시 체크할 수 있다. */
export function PickedRows({
  library,
  picks,
  times,
  hidden = false,
  onChange,
  onTime,
}: {
  library: Library;
  picks: Picks;
  /** 이 방에서만 바꾼 풀이 시간 */
  times: Record<string, number | null>;
  hidden?: boolean;
  onChange: (picks: Picks) => void;
  onTime: (ids: string[], seconds: number | null) => void;
}) {
  // 휴대폰에서는 체크만 먼저 보이고, 시간과 순서는 펼쳐서 바꾼다.
  const [detail, setDetail] = useState(false);
  const rows = listedQuestions(library, picks);
  if (rows.length === 0) return null;
  const time = (question: { id: string; seconds: number | null }) =>
    times[question.id] === undefined ? question.seconds : times[question.id]!;
  const common = new Set(rows.map(time));
  const controls = detail ? 'flex' : 'hidden lg:flex';
  let number = 0;

  return (
    <>
      <ol aria-label="낼 문제" className="divide-y divide-line border-b border-line">
        {rows.map((question, index) => {
          const on = !picks.off.includes(question.id);
          if (on) number += 1;
          const name = hidden ? `문제 ${index + 1} (내용 가림)` : question.text;
          return (
            <li key={question.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
              <label className="flex min-h-12 min-w-0 flex-1 basis-56 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  className={BOX}
                  checked={on}
                  onChange={() => onChange(toggleRow(picks, question.id))}
                />
                <span className="grid h-8 min-w-8 shrink-0 place-items-center rounded-lg bg-track px-1 text-base font-bold tabular-nums">
                  {on ? number : '-'}
                </span>
                <span className="min-w-0">
                  <span className={`block text-lg leading-snug font-semibold ${on ? '' : 'text-ink-soft'}`}>{name}</span>
                  <span className="block text-base leading-snug text-ink-soft">
                    {TYPE_NAMES[question.type]}
                    {!on && ' · 이번에는 내지 않음'}
                  </span>
                </span>
              </label>
              <div className={`${controls} ml-auto items-center gap-2`}>
                <TimeSelect
                  label={`${index + 1}번째 문제 풀이 시간`}
                  value={time(question)}
                  onChange={(seconds) => onTime([question.id], seconds)}
                />
                <button
                  type="button"
                  className={SMALL}
                  aria-label={`${index + 1}번째 문제 위로`}
                  disabled={index === 0}
                  onClick={() => onChange({ ...picks, rows: move(rows.map(({ id }) => id), index, -1) })}
                >
                  ▲
                </button>
                <button
                  type="button"
                  className={SMALL}
                  aria-label={`${index + 1}번째 문제 아래로`}
                  disabled={index === rows.length - 1}
                  onClick={() => onChange({ ...picks, rows: move(rows.map(({ id }) => id), index, 1) })}
                >
                  ▼
                </button>
              </div>
            </li>
          );
        })}
      </ol>
      <button
        type="button"
        className="mt-2 min-h-12 text-lg font-semibold text-accent-deep underline underline-offset-4 lg:hidden"
        onClick={() => setDetail(!detail)}
      >
        {detail ? '시간과 순서 접기' : '시간과 순서 바꾸기'}
      </button>
      <label className={`${controls} mt-3 flex-wrap items-center justify-end gap-3 text-lg text-ink-soft`}>
        풀이 시간 한꺼번에 바꾸기
        <TimeSelect
          value={common.size === 1 ? [...common][0]! : undefined}
          onChange={(seconds) => onTime(rows.map(({ id }) => id), seconds)}
          className="text-ink"
        />
      </label>
    </>
  );
}
