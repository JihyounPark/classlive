import { useState } from 'react';
import type { QuestionDraft } from '../data';
import { LINK, SECONDARY } from './buttons';
import { Dialog } from './Dialog';
import { EditQuestionDialog } from './EditQuestionDialog';
import { QuestionView } from './QuestionView';

/** 방에 넣은 문제를 정답까지 차례로 넘겨 본다. 교수 화면에만 띄운다. */
export function PreviewDialog<T extends QuestionDraft & { id: string }>({
  questions,
  edit,
  onClose,
}: {
  questions: T[];
  /** 없으면 보기만 한다. */
  edit?: { can: (question: T) => boolean; save: (question: T, draft: QuestionDraft) => Promise<void> };
  onClose: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [editing, setEditing] = useState(false);
  const question = questions[Math.min(index, questions.length - 1)];
  if (!question) return null;
  if (editing && edit) {
    return (
      <EditQuestionDialog
        question={question}
        onSave={(draft) => edit.save(question, draft)}
        onClose={() => setEditing(false)}
      />
    );
  }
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
      <QuestionView question={question} large />
      <p className="mt-5 text-base text-ink-soft">
        이 창은 교수 화면에만 보입니다. 화면을 그대로 공유 중이면 학생에게도 정답이 보입니다.
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <button type="button" className={SECONDARY} disabled={index === 0} onClick={() => setIndex(index - 1)}>
          이전 문제
        </button>
        <div className="flex flex-wrap items-center gap-4">
          {edit?.can(question) && (
            <button type="button" className={LINK} onClick={() => setEditing(true)}>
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
