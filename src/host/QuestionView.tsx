import type { ReactNode } from 'react';
import type { QuestionDraft } from '../data';
import { secondsText } from '../ui/time';
import { TYPE_NAMES } from './question-types';
import { t } from '../i18n';

/** 문제를 정답까지 보여 준다. 교수 화면에만 쓴다. */
export function QuestionView({ question, large = false }: { question: QuestionDraft; large?: boolean }) {
  const { type, text, options, answer, samples, seconds } = question;
  const row = (key: number, mark: ReactNode, label: string, correct = false) => (
    <li
      key={key}
      className={`flex min-h-12 items-center gap-3 rounded-xl border-2 px-3 py-1.5 text-lg font-semibold ${
        correct ? 'border-open bg-open-wash' : 'border-line'
      }`}
    >
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-track text-base font-bold">{mark}</span>
      <span className="min-w-0 flex-1">{label}</span>
      {correct && <span className="shrink-0 font-bold text-open">{t('✓ 정답')}</span>}
    </li>
  );
  const list = 'mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2';
  return (
    <>
      <p className="mt-1 text-base text-ink-soft">{t('{1} · 풀이 시간 {2}', TYPE_NAMES[type], secondsText(seconds))}</p>
      <p className={`mt-2 leading-snug font-bold ${large ? 'text-[1.75rem] sm:text-4xl' : 'text-2xl'}`}>{text}</p>
      {type === 'choice' && (
        <>
          <ol className={list}>{options.map((option, i) => row(i, i + 1, option, i === answer))}</ol>
          {answer === null && <p className="mt-3 text-base text-ink-soft">{t('정답을 정하지 않은 문제입니다.')}</p>}
        </>
      )}
      {type === 'scale' && (
        <ol className={list}>
          {row(1, 1, options[0] ?? '')}
          {row(5, 5, options[1] ?? '')}
        </ol>
      )}
      {type === 'short' && (
        <p className="mt-4 text-lg text-ink-soft">{t('학생이 40자까지 직접 씁니다.')}{samples.length > 0 && t(' 연습용 예상 답: {1}', samples.join(', '))}
        </p>
      )}
    </>
  );
}
