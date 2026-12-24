import type { QuestionDraft } from '../data';
import { Dialog } from './Dialog';
import { QuestionForm } from './QuestionForm';

export function EditQuestionDialog({
  question,
  onSave,
  onClose,
}: {
  question: QuestionDraft;
  onSave: (draft: QuestionDraft) => Promise<void>;
  onClose: () => void;
}) {
  return (
    <Dialog label="문제 고치기" onClose={onClose} className="max-w-3xl">
      <h2 className="mb-4 text-2xl font-bold">문제 고치기</h2>
      <QuestionForm
        question={question}
        onSave={async (draft) => {
          await onSave(draft);
          onClose();
        }}
        onCancel={onClose}
      />
    </Dialog>
  );
}
