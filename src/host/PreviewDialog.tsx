import { useState, type ReactNode } from 'react';
import type { QuestionDraft } from '../data';
import { secondsText } from '../ui/time';
import { SECONDARY } from './buttons';
import { Dialog } from './Dialog';
import { TYPE_NAMES } from './question-types';
import { QuestionForm } from './QuestionForm';

/** 낼 문제를 정답까지 차례로 넘겨 본다. 교수 화면에만 띄운다. */
export function PreviewDialog<T extends QuestionDraft & { id: string }>({
  questions,
  once,
  canEdit = () => true,
  onSave,
  onClose,
}: {
  questions: T[];
  once: boolean;
  canEdit?: (question: T) => boolean;
  onSave: (question: T, draft: QuestionDraft) => Promise<void>;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [editing, setEditing] = useState(false);
  const question = questions[Math.min(index, questions.length - 1)];
  if (!question) return null;

  if (editing) {
    return (
      <Dialog label="문제 고치기" onClose={() => setEditing(false)} className="max-w-3xl">
        <h2 className="mb-4 text-2xl font-bold">문제 고치기</h2>
        <QuestionForm
          question={question}
          onSave={async (draft) => {
            await onSave(question, draft);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      </Dialog>
    );
  }

  const { type, text, options, answer, samples, seconds } = question;
  const row = (key: number, mark: ReactNode, label: string, correct = false) => (
    <li
      key={key}
      className={`flex min-h-14 items-center gap-4 rounded-xl border-2 px-4 py-2 text-xl font-semibold ${
        correct ? 'border-open bg-open-wash' : 'border-line'
      }`}
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-track text-lg font-bold">{mark}</span>
      <span className="min-w-0 flex-1">{label}</span>
      {correct && <span className="shrink-0 font-bold text-open">✓ 정답</span>}
    </li>
  );
  return (
    <Dialog key="view" label="문제 미리보기" onClose={onClose} className="max-w-3xl">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">문제 미리보기</h2>
        <div className="flex items-center gap-4">
          <span className="text-lg font-semibold text-ink-soft tabular-nums">
            {index + 1} / {questions.length}
          </span>
          <button type="button" className={SECONDARY} onClick={onClose}>
            닫기
          </button>
        </div>
      </div>
      <p className="mt-4 flex flex-wrap gap-x-4 text-lg font-semibold text-ink-soft">
        <span>{TYPE_NAMES[type]}</span>
        <span>풀이 시간 {secondsText(seconds)}</span>
        <span>{once ? '답은 한 번만' : '답을 계속 바꿀 수 있음'}</span>
      </p>
      <p className="mt-3 text-[1.75rem] leading-snug font-bold sm:text-4xl">{text}</p>
      {type === 'choice' && (
        <>
          <ol className="mt-5 grid gap-2.5">
            {options.map((option, i) => row(i, i + 1, option, i === answer))}
          </ol>
          {answer === null && <p className="mt-3 text-lg text-ink-soft">정답을 정하지 않은 문제입니다.</p>}
        </>
      )}
      {type === 'scale' && (
        <ol className="mt-5 grid gap-2.5">
          {row(1, 1, options[0] ?? '')}
          {row(5, 5, options[1] ?? '')}
        </ol>
      )}
      {type === 'short' && (
        <p className="mt-5 text-lg text-ink-soft">
          학생이 40자까지 직접 씁니다.
          {samples.length > 0 && ` 연습용 예상 답: ${samples.join(', ')}`}
        </p>
      )}
      <p className="mt-5 text-base text-ink-soft">
        이 창은 교수 화면에만 보입니다. 화면을 그대로 공유 중이면 학생에게도 정답이 보입니다.
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <button type="button" className={SECONDARY} disabled={index === 0} onClick={() => setIndex(index - 1)}>
          이전 문제
        </button>
        <div className="flex flex-wrap items-center gap-4">
          {canEdit(question) && (
            <button
              type="button"
              className="min-h-12 text-lg font-semibold text-accent-deep underline underline-offset-4"
              onClick={() => setEditing(true)}
            >
              이 문제 고치기
            </button>
          )}
          <button
            type="button"
            className={SECONDARY}
            disabled={index >= questions.length - 1}
            onClick={() => setIndex(index + 1)}
          >
            다음 문제
          </button>
        </div>
      </div>
    </Dialog>
  );
}
