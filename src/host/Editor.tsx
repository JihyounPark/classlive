import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { backend, type QuestionDraft, type Room, type SavedQuestion } from '../data';
import { useQuestions } from '../data/hooks';
import { Brand } from './Brand';
import { SECONDARY, SMALL } from './buttons';
import { ConfirmDelete } from './ConfirmDelete';
import { ImportDialog } from './ImportDialog';
import { secondsText } from '../ui/time';
import { optionSummary, TYPE_NAMES } from './question-types';
import { QuestionForm } from './QuestionForm';
import { useAction } from './useAction';
import { originalOf } from '../data/english';
import { t } from '../i18n';

type Deleting =
  | { kind: 'question'; question: SavedQuestion }
  /** 유형이나 보기를 바꿔 받은 답이 지워지는 수정 */
  | { kind: 'edit'; question: SavedQuestion; draft: QuestionDraft };

/** 문제를 미리 쓰고 순서를 정하고 정리하는 화면. 학생에게 보이지 않게 수업 전에 쓴다. */
export function Editor({ room }: { room: Room }) {
  const { code } = room;
  const { questions, failed } = useQuestions(code);
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Deleting | null>(null);
  const [importing, setImporting] = useState(false);
  /** 저장한 결과. 누른 버튼 가까이에 보여 준다. */
  const [notice, setNotice] = useState<{ at: 'list' | 'form'; text: string } | null>(null);
  const { busy, error, run } = useAction();
  const navigate = useNavigate();
  // 나간 방이나 끝난 방에서 시작하면 학생에게 보이지 않는다.
  const closed = room.entry === 'left' || room.entry === 'ended';
  const target = questions?.find((question) => question.id === editing);

  const start = (question: SavedQuestion) =>
    void run(async () => {
      await backend.startQuestion(code, question, {
        showResult: room.settings.stats,
        once: room.settings.once,
      });
      navigate(`/host/${code}`);
    });

  function finish(message: string) {
    setNotice({ at: 'form', text: message });
    setEditing(null);
  }

  async function save(draft: QuestionDraft) {
    if (!target) {
      await backend.addQuestion(code, draft);
      finish(t('저장했습니다. 다음 문제를 이어서 쓸 수 있습니다.'));
      return;
    }
    const losesAnswers =
      draft.type !== target.type ||
      (draft.type === 'choice' && JSON.stringify(draft.options) !== JSON.stringify(originalOf(target).options));
    if (losesAnswers && (await backend.countAnswers(code, target.id)) > 0) {
      setDeleting({ kind: 'edit', question: target, draft });
      return;
    }
    await backend.updateQuestion(code, target, draft);
    finish(t('고쳤습니다.'));
  }

  const keep = (saved: SavedQuestion[]) =>
    void run(async () => {
      const added = await backend.copyToLibrary(saved);
      setNotice({
        at: 'list',
        text: added
          ? t('문제 {1}개를 문제 만들기에 저장했습니다. 다른 방에서도 쓸 수 있습니다.', added)
          : t('이 방의 문제는 이미 문제 만들기에 모두 있습니다.'),
      });
    });

  return (
    <main className="mx-auto min-h-dvh max-w-[90rem] px-5 py-4 lg:px-7">
      <Brand />
      <div className="flex items-center justify-between gap-4">
        <p className="min-w-0 text-xl font-bold">{t('{1} · {2}번 방', room.title, code)}</p>
        <Link
          to={closed ? `/host/previous/${code}` : `/host/${code}`}
          className={`${SECONDARY} flex shrink-0 items-center`}
        >
          {closed ? t('이전 방') : t('제어판')}
        </Link>
      </div>

      <div className="mt-4 grid grid-cols-1 items-start gap-x-8 lg:grid-cols-2">
      <section className="min-w-0">
      <h1 className="text-3xl font-bold">{t('문제 목록')}</h1>
      {closed && (
        <p className="mt-2 text-lg text-ink-soft">{t('열려 있지 않은 방입니다. 여기서 문제를 고칠 수는 있지만, 문제를 내려면 이전 방에서 방을 열어 주세요.')}</p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={SMALL} onClick={() => setImporting(true)}>{t('만들어 둔 문제 가져오기')}</button>
        {!!questions?.length && (
          <button type="button" className={SMALL} disabled={busy} onClick={() => keep(questions)}>{t('이 방 문제를 문제 만들기에 저장')}</button>
        )}
      </div>
      {notice?.at === 'list' && (
        <p role="status" className="mt-3 text-lg font-semibold text-open">
          {notice.text}
        </p>
      )}
      {questions === null && !failed && <p className="mt-3 text-lg text-ink-soft">{t('불러오는 중')}</p>}
      {questions?.length === 0 && (
        <p className="mt-3 text-lg text-ink-soft">{t('아직 문제가 없습니다. 만들어 둔 문제를 가져오거나 아래에서 새로 써 주세요.')}</p>
      )}
      <p role="alert" className="mt-2 text-lg font-semibold text-danger">
        {failed ? t('문제를 읽지 못했습니다. 화면을 새로고침해 주세요.') : error}
      </p>
      <ol className="mt-2 grid gap-3">
        {questions?.map((question, index) => {
          const before = questions[index - 1];
          const after = questions[index + 1];
          return (
            <li key={question.id} className="rounded-2xl border border-line bg-surface p-4">
              <div className="flex items-center gap-2">
                <p className="text-base font-semibold mr-auto text-ink-soft">
                  {t('{1}번 · {2}', index + 1, TYPE_NAMES[question.type])}
                  {question.seconds !== null && ` · ${secondsText(question.seconds)}`}
                  {question.asked && t(' · 낸 문제')}
                  {question.revoted && t(' · 다시 투표함')}
                </p>
                <button
                  type="button"
                  className={SMALL}
                  aria-label={t('{1}번 문제 위로', index + 1)}
                  disabled={busy || !before}
                  onClick={() => before && void run(() => backend.swapQuestions(code, question, before))}
                >
                  ▲
                </button>
                <button
                  type="button"
                  className={SMALL}
                  aria-label={t('{1}번 문제 아래로', index + 1)}
                  disabled={busy || !after}
                  onClick={() => after && void run(() => backend.swapQuestions(code, question, after))}
                >
                  ▼
                </button>
              </div>
              <p className="mt-1 text-xl font-bold">{question.text}</p>
              {question.type === 'choice' && (
                <p className="mt-1 text-base text-ink-soft">{optionSummary(question)}</p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className={SMALL} disabled={busy || closed} onClick={() => start(question)}>
                  {question.asked ? t('다시 시작') : t('시작')}
                </button>
                <button
                  type="button"
                  className={SMALL}
                  onClick={() => {
                    setNotice(null);
                    setEditing(question.id);
                  }}
                >{t('고치기')}</button>
                <button
                  type="button"
                  className={SMALL}
                  aria-label={t('{1}번 문제 삭제', index + 1)}
                  onClick={() => setDeleting({ kind: 'question', question })}
                >{t('삭제')}</button>
              </div>
            </li>
          );
        })}
      </ol>

      </section>

      {/* PC에서는 목록을 내려도 쓰던 문제가 옆에 남는다. */}
      <div className="mt-8 min-w-0 lg:sticky lg:top-4 lg:mt-0">
        <h2 className="mb-3 text-2xl font-bold">{target ? t('문제 고치기') : t('새 문제')}</h2>
        {notice?.at === 'form' && notice.text && (
          <p role="status" className="mb-3 text-lg font-semibold text-open">
            {notice.text}
          </p>
        )}
        <QuestionForm
          // 고칠 문제가 바뀌면 입력란을 새로 채운다.
          key={target?.id ?? 'new'}
          question={target}
          onSave={save}
          onCancel={target && (() => finish(''))}
          onStart={closed ? undefined : async (draft) => start(await backend.addQuestion(code, draft))}
        />
      </div>
      </div>

      {deleting?.kind === 'question' && (
        <ConfirmDelete
          title={t('이 문제를 지울까요?')}
          confirm={t('문제 지우기')}
          count={() => backend.countAnswers(code, deleting.question.id)}
          describe={(answers) => t('"{1}" 문제와 받은 답 {2}개가 지워집니다.', deleting.question.text, answers)}
          onConfirm={async () => {
            await backend.deleteQuestion(code, deleting.question.id);
            if (editing === deleting.question.id) setEditing(null);
          }}
          onClose={() => setDeleting(null)}
        />
      )}
      {deleting?.kind === 'edit' && (
        <ConfirmDelete
          title={t('받은 답을 지우고 고칠까요?')}
          confirm={t('지우고 고치기')}
          count={() => backend.countAnswers(code, deleting.question.id)}
          describe={(answers) =>
            t('유형이나 보기를 바꾸면 이 문제에서 받은 답 {1}개가 맞지 않게 되어 지워집니다.', answers)
          }
          onConfirm={async () => {
            await backend.updateQuestion(code, deleting.question, deleting.draft);
            finish(t('고쳤습니다.'));
          }}
          onClose={() => setDeleting(null)}
        />
      )}
      {importing && (
        <ImportDialog
          onImport={async (drafts) => {
            await backend.addQuestions(code, drafts);
            setNotice({ at: 'list', text: t('문제 {1}개를 가져왔습니다.', drafts.length) });
          }}
          onClose={() => setImporting(false)}
        />
      )}
    </main>
  );
}
