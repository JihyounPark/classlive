import { useMemo, useState } from 'react';
import type { AnswerValue } from '../data';
import { useHiddenWords, useRoomBackend } from '../data/hooks';
import { useAction } from './useAction';
import { useThrottled } from './useThrottled';
import { ViewSwitch } from './ViewSwitch';
import { WordCloud } from './WordCloud';
import { tallyWords, type Word } from './words';
import { t } from '../i18n';

const VIEWS = [
  { value: 'cloud', get label() { return t('구름'); } },
  { value: 'list', get label() { return t('목록'); } },
] as const;

export function ShortResult({
  code,
  questionId,
  values,
  readOnly,
}: {
  code: string;
  questionId: string;
  values: AnswerValue[];
  /** 강의실 화면에서는 숨기지 않고 보기만 한다. */
  readOnly: boolean;
}) {
  const [view, setView] = useState<'cloud' | 'list'>('cloud');
  const backend = useRoomBackend();
  const { hidden, failed } = useHiddenWords(code, questionId);
  const { error, run } = useAction();
  const latest = useThrottled(values, 500);
  const all = useMemo(() => tallyWords(latest), [latest]);
  const words = useMemo(() => all.filter((word) => !hidden?.includes(word.key)), [all, hidden]);
  const hiddenCount = all.length - words.length;

  // 숨긴 목록을 읽기 전에는 아무 답도 띄우지 않는다.
  if (failed) {
    return (
      <p role="alert" className="m-auto text-2xl font-semibold text-danger">{t('결과를 불러오지 못했습니다. 화면을 새로고침해 주세요.')}</p>
    );
  }
  if (!hidden) return <p className="m-auto text-2xl text-ink-soft">{t('불러오는 중')}</p>;

  const hide = (word: Word) => void run(() => backend.hideWord(code, questionId, word.key));

  return (
    <div className="flex flex-1 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {!readOnly && <p className="text-xl text-ink-soft">{t('답을 누르면 두 화면에서 숨깁니다.')}</p>}
        <div className="ml-auto flex flex-wrap items-center gap-4">
          {!readOnly && hiddenCount > 0 && (
            <button
              type="button"
              className="min-h-12 text-xl font-semibold text-accent-deep underline underline-offset-4"
              onClick={() => void run(() => backend.showAllWords(code, questionId))}
            >{t('숨긴 답 {1}개 다시 보이기', hiddenCount)}</button>
          )}
          {!readOnly && <ViewSwitch label={t('결과 모양')} options={VIEWS} value={view} onChange={setView} />}
        </div>
      </div>
      {error && (
        <p role="alert" className="text-xl font-semibold text-danger">
          {error}
        </p>
      )}
      {view === 'cloud' ? (
        <WordCloud words={words} onHide={readOnly ? undefined : hide} />
      ) : (
        <ul className="flex flex-wrap content-start gap-3">
          {words.map((word) => (
            <li key={word.key}>
              <button
                type="button"
                disabled={readOnly}
                onClick={() => hide(word)}
                className="flex min-h-14 items-baseline gap-3 rounded-xl border-2 border-line bg-surface px-5 py-2 text-left text-2xl font-semibold"
              >
                {word.label}
                <span className="text-ink-soft tabular-nums">{t('{1}명', word.count)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
