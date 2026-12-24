import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { Library, LibraryQuestion } from '../data';
import { LINK, PRIMARY, SECONDARY, SMALL } from './buttons';
import { insertTicked, move, removeRow, tickAll, tickOne, toggleRow, ungroupedQuestions, type Picks } from './pick';
import { TYPE_NAMES } from './question-types';
import { TimeSelect } from './TimeSelect';
import { t } from '../i18n';

export const BOX = 'size-6 shrink-0 accent-accent';

/** 이미 넣은 문제에 체크상자 대신 두는 표시 */
function Added() {
  return (
    <span role="img" aria-label={t('이미 넣음')} className="grid size-6 shrink-0 place-items-center text-lg font-bold text-open">
      ✓
    </span>
  );
}

function GroupBox({
  title,
  questions,
  picks,
  hidden,
  onChange,
}: {
  title: string;
  questions: LibraryQuestion[];
  picks: Picks;
  hidden: boolean;
  onChange: (picks: Picks) => void;
}) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLInputElement>(null);
  const ids = questions.map(({ id }) => id);
  const added = ids.filter((id) => picks.rows.includes(id)).length;
  const left = ids.length - added;
  const ticked = ids.filter((id) => picks.ticked.includes(id)).length;
  const partly = ticked > 0 && ticked < left;
  useEffect(() => {
    if (box.current) box.current.indeterminate = partly;
  }, [partly]);

  const counts = [
    added > 0 && (left === 0 ? t('{1}개 모두 넣음', added) : t('{1}개 넣음', added)),
    ticked > 0 ? t('{1} / {2}개', ticked, left) : added === 0 && t('{1}개', ids.length),
  ].filter(Boolean);
  const done = ids.length > 0 && left === 0;
  return (
    <div className={`overflow-hidden rounded-xl border-2 bg-surface ${ticked ? 'border-accent' : 'border-line'}`}>
      <div className={`flex min-h-14 items-center gap-3 pl-3 ${ticked ? 'bg-accent-wash' : ''}`}>
        {done ? (
          <Added />
        ) : (
          <input
            ref={box}
            type="checkbox"
            aria-label={t('{1} 전체', title)}
            className={BOX}
            disabled={ids.length === 0}
            checked={ticked > 0 && ticked === left}
            onChange={() => onChange(tickAll(picks, ids))}
          />
        )}
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex min-h-14 min-w-0 flex-1 items-center gap-2 pr-3 text-left"
        >
          <span className={`min-w-0 flex-1 text-lg leading-snug font-bold ${done ? 'text-ink-soft' : ''}`}>{title}</span>
          <span className="shrink-0 text-right text-base whitespace-pre-line text-ink-soft">{counts.join('\n')}</span>
          <span aria-hidden className="shrink-0 text-accent-deep">
            {open ? '▴' : '▾'}
          </span>
        </button>
      </div>
      {open && (
        <ul aria-label={t('{1} 문제', title)} className="max-h-96 overflow-y-auto">
          {questions.map((question, index) => {
            const inside = picks.rows.includes(question.id);
            const name = (
              <span className={`min-w-0 flex-1 text-base leading-snug font-semibold ${inside ? 'text-ink-soft' : ''}`}>
                {hidden ? t('문제 {1} (내용 가림)', index + 1) : question.text}
              </span>
            );
            const row = 'flex min-h-12 items-center gap-3 border-t border-line py-2 pr-3 pl-7';
            return (
              <li key={question.id}>
                {inside ? (
                  <div className={row}>
                    <Added />
                    {name}
                  </div>
                ) : (
                  <label className={`${row} cursor-pointer`}>
                    <input
                      type="checkbox"
                      className={BOX}
                      checked={picks.ticked.includes(question.id)}
                      onChange={() => onChange(tickOne(picks, question.id))}
                    />
                    {name}
                  </label>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** 만들어 둔 그룹을 펼쳐 문제를 고르고, "넣기"로 낼 문제 목록에 보낸다. 넣은 뒤로 두 목록은 따로 움직인다. */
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
  const loose = ungroupedQuestions(library);
  if (questions.length === 0) {
    return (
      <div>
        <p className="text-lg text-ink-soft">{t('아직 만들어 둔 문제가 없습니다.')}</p>
        <Link to="/host/questions" className={`${SECONDARY} mt-3 inline-flex items-center`}>{t('문제 만들러 가기')}</Link>
      </div>
    );
  }
  const count = picks.ticked.length;
  return (
    <div className="grid grid-cols-1 gap-2.5">
      {groups.map((group) => (
        <GroupBox
          key={group.id}
          title={group.title}
          questions={group.questionIds.flatMap((id) => questions.find((question) => question.id === id) ?? [])}
          picks={picks}
          hidden={hidden}
          onChange={onChange}
        />
      ))}
      {loose.length > 0 && (
        <GroupBox title={t('그룹에 없는 문제')} questions={loose} picks={picks} hidden={hidden} onChange={onChange} />
      )}
      <button
        type="button"
        className={`${PRIMARY} mt-1 w-full px-3!`}
        disabled={count === 0}
        onClick={() => onChange(insertTicked(picks))}
      >
        {count ? t('고른 문제 {1}개 넣기', count) : t('넣을 문제를 체크하세요')}
      </button>
    </div>
  );
}

/** 낼 문제의 목록. 체크를 풀어도 자리에 남아 다시 체크할 수 있다. */
export function PickedRows({
  rows,
  picks,
  hidden = false,
  current,
  onChange,
  onTime,
  onPreview,
}: {
  /** 목록에 나온 문제. 풀이 시간은 이 방에서 바꾼 값이다. */
  rows: LibraryQuestion[];
  picks: Picks;
  hidden?: boolean;
  /** 아래에 미리 보고 있는 문제 */
  current?: string;
  onChange: (picks: Picks) => void;
  onTime: (ids: string[], seconds: number | null) => void;
  onPreview?: (id: string) => void;
}) {
  // 휴대폰에서는 체크만 먼저 보이고, 시간과 순서는 펼쳐서 바꾼다.
  const [detail, setDetail] = useState(false);
  if (rows.length === 0) return null;
  const common = new Set(rows.map(({ seconds }) => seconds));
  const controls = detail ? 'flex' : 'hidden lg:flex';
  let number = 0;

  return (
    <>
      <ol aria-label={t('낼 문제')} className="grid grid-cols-1 gap-1">
        {rows.map((question, index) => {
          const on = !picks.off.includes(question.id);
          if (on) number += 1;
          const seen = question.id === current;
          const name = hidden ? t('문제 {1} (내용 가림)', index + 1) : question.text;
          const text = (
            <>
              <span className={`block text-lg leading-snug font-semibold ${on ? '' : 'text-ink-soft'}`}>{name}</span>
              <span className="block text-base leading-snug text-ink-soft">
                {TYPE_NAMES[question.type]}
                {!on && t(' · 이번에는 내지 않음')}
              </span>
            </>
          );
          return (
            <li
              key={question.id}
              className={`flex flex-wrap items-center gap-x-2 gap-y-2 rounded-xl px-2 py-1.5 ${seen ? 'bg-accent-wash' : ''}`}
            >
              <div className="flex min-h-12 min-w-0 flex-1 basis-56 items-center gap-3">
                <input
                  type="checkbox"
                  aria-label={t('{1} 내기', name)}
                  className={BOX}
                  checked={on}
                  onChange={() => onChange(toggleRow(picks, question.id))}
                />
                <span
                  className={`grid h-8 min-w-8 shrink-0 place-items-center rounded-lg px-1 text-base font-bold tabular-nums ${
                    seen && on ? 'bg-accent text-white' : 'bg-track'
                  }`}
                >
                  {on ? number : '–'}
                </span>
                {onPreview ? (
                  <button
                    type="button"
                    aria-pressed={seen}
                    className="min-h-12 min-w-0 flex-1 text-left"
                    onClick={() => onPreview(question.id)}
                  >
                    {text}
                  </button>
                ) : (
                  <span className="min-w-0 flex-1">{text}</span>
                )}
                <button
                  type="button"
                  aria-label={t('{1}번째 문제 목록에서 빼기', index + 1)}
                  className="min-h-12 min-w-10 shrink-0 rounded-lg text-xl font-bold text-ink-soft hover:bg-accent-wash lg:hidden"
                  onClick={() => onChange(removeRow(picks, question.id))}
                >
                  ✕
                </button>
              </div>
              <div className={`${controls} ml-auto items-center gap-2`}>
                <TimeSelect
                  label={t('{1}번째 문제 풀이 시간', index + 1)}
                  value={question.seconds}
                  onChange={(seconds) => onTime([question.id], seconds)}
                />
                <button
                  type="button"
                  className={SMALL}
                  aria-label={t('{1}번째 문제 위로', index + 1)}
                  disabled={index === 0}
                  onClick={() => onChange({ ...picks, rows: move(rows.map(({ id }) => id), index, -1) })}
                >
                  ▲
                </button>
                <button
                  type="button"
                  className={SMALL}
                  aria-label={t('{1}번째 문제 아래로', index + 1)}
                  disabled={index === rows.length - 1}
                  onClick={() => onChange({ ...picks, rows: move(rows.map(({ id }) => id), index, 1) })}
                >
                  ▼
                </button>
                <button
                  type="button"
                  aria-label={t('{1}번째 문제 목록에서 빼기', index + 1)}
                  className="min-h-12 min-w-10 rounded-lg text-xl font-bold text-ink-soft hover:bg-accent-wash max-lg:hidden"
                  onClick={() => onChange(removeRow(picks, question.id))}
                >
                  ✕
                </button>
              </div>
            </li>
          );
        })}
      </ol>
      <button type="button" className={`${LINK} mt-2 lg:hidden`} onClick={() => setDetail(!detail)}>
        {detail ? t('시간과 순서 접기') : t('시간과 순서 바꾸기')}
      </button>
      <label className={`${controls} mt-3 flex-wrap items-center justify-end gap-3 text-lg text-ink-soft`}>{t('풀이 시간 한꺼번에 바꾸기')}<TimeSelect
          value={common.size === 1 ? [...common][0]! : undefined}
          onChange={(seconds) => onTime(rows.map(({ id }) => id), seconds)}
          className="text-ink"
        />
      </label>
    </>
  );
}
