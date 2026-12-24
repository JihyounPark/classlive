import { useState } from 'react';
import type { LibraryQuestion, QuestionDraft } from '../data';
import { CARD, LINK, SMALL } from './buttons';
import { EditQuestionDialog } from './EditQuestionDialog';
import { QuestionView } from './QuestionView';
import { t } from '../i18n';

/** 낼 문제를 목록 바로 아래에서 정답까지 미리 본다. */
export function PreviewCard({
  question,
  picked,
  hidden,
  onMove,
  onSave,
}: {
  question: LibraryQuestion;
  /** 이번에 낼 문제. 순서대로 */
  picked: LibraryQuestion[];
  hidden: boolean;
  onMove: (id: string) => void;
  onSave: (question: LibraryQuestion, draft: QuestionDraft) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const at = picked.findIndex(({ id }) => id === question.id);
  const step = (to: LibraryQuestion | undefined, label: string, mark: string) => (
    <button type="button" className={SMALL} aria-label={label} disabled={!to} onClick={() => to && onMove(to.id)}>
      {mark}
    </button>
  );
  return (
    <section aria-label={t('문제 미리보기')} className={CARD}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 className="text-xl font-bold">{t('문제 미리보기')}{' '}
          <span className="ml-1 text-lg font-semibold text-ink-soft tabular-nums">
            {at < 0 ? t('이번에는 내지 않음') : `${at + 1} / ${picked.length}`}
          </span>
        </h2>
        <div className="flex items-center gap-3">
          {!hidden && (
            <button type="button" className={LINK} onClick={() => setEditing(true)}>{t('이 문제 고치기')}</button>
          )}
          {step(at < 0 ? undefined : picked[at - 1], t('이전 문제'), '◀')}
          {step(at < 0 ? picked[0] : picked[at + 1], t('다음 문제'), '▶')}
        </div>
      </div>
      {hidden ? (
        <p className="mt-2 text-lg text-ink-soft">{t('내용을 가렸습니다. “내용 보이기”를 누르면 문제와 정답이 나옵니다.')}</p>
      ) : (
        <QuestionView question={question} />
      )}
      {editing && (
        <EditQuestionDialog
          question={question}
          onSave={(draft) => onSave(question, draft)}
          onClose={() => setEditing(false)}
        />
      )}
    </section>
  );
}
