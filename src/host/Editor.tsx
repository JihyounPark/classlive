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
import { readScreenStats } from './useScreenStats';
import { useAction } from './useAction';

type Deleting =
  | { kind: 'question'; question: SavedQuestion }
  /** 유형이나 보기를 바꿔 받은 답이 지워지는 수정 */
  | { kind: 'edit'; question: SavedQuestion; draft: QuestionDraft }
  | { kind: 'answers' }
  | { kind: 'room' };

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
  // 끝낸 방에서 시작하면 학생에게 보이지 않는다.
  const ended = room.entry === 'ended';
  const target = questions?.find((question) => question.id === editing);

  const start = (question: SavedQuestion) =>
    void run(async () => {
      await backend.startQuestion(code, question, {
        showResult: readScreenStats(),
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
      finish('저장했습니다. 다음 문제를 이어서 쓸 수 있습니다.');
      return;
    }
    const losesAnswers =
      draft.type !== target.type ||
      (draft.type === 'choice' && JSON.stringify(draft.options) !== JSON.stringify(target.options));
    if (losesAnswers && (await backend.countAnswers(code, target.id)) > 0) {
      setDeleting({ kind: 'edit', question: target, draft });
      return;
    }
    await backend.updateQuestion(code, target, draft);
    finish('고쳤습니다.');
  }

  const keep = (saved: SavedQuestion[]) =>
    void run(async () => {
      const added = await backend.copyToLibrary(saved);
      setNotice({
        at: 'list',
        text: added
          ? `문제 ${added}개를 문제 만들기에 저장했습니다. 다른 방에서도 쓸 수 있습니다.`
          : '이 방의 문제는 이미 문제 만들기에 모두 있습니다.',
      });
    });

  return (
    <main className="mx-auto min-h-dvh max-w-[90rem] px-5 py-4 lg:px-7">
      <Brand />
      <div className="flex items-center justify-between gap-4">
        <p className="min-w-0 text-xl font-bold">
          {room.title} · {code}번 방
        </p>
        <Link to={`/host/${code}`} className={`${SECONDARY} flex shrink-0 items-center`}>
          입장 화면
        </Link>
      </div>

      <div className="mt-4 grid grid-cols-1 items-start gap-x-8 lg:grid-cols-2">
      <section className="min-w-0">
      <h1 className="text-3xl font-bold">문제 목록</h1>
      {ended && (
        <p className="mt-2 text-lg font-semibold text-danger">
          끝난 방입니다. 문제를 내려면 입장 화면에서 방을 다시 열어 주세요.
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={SMALL} onClick={() => setImporting(true)}>
          만들어 둔 문제 가져오기
        </button>
        {!!questions?.length && (
          <button type="button" className={SMALL} disabled={busy} onClick={() => keep(questions)}>
            이 방 문제를 문제 만들기에 저장
          </button>
        )}
      </div>
      {notice?.at === 'list' && (
        <p role="status" className="mt-3 text-lg font-semibold text-open">
          {notice.text}
        </p>
      )}
      {questions === null && !failed && <p className="mt-3 text-lg text-ink-soft">불러오는 중</p>}
      {questions?.length === 0 && (
        <p className="mt-3 text-lg text-ink-soft">아직 문제가 없습니다. 만들어 둔 문제를 가져오거나 아래에서 새로 써 주세요.</p>
      )}
      <p role="alert" className="mt-2 text-lg font-semibold text-danger">
        {failed ? '문제를 읽지 못했습니다. 화면을 새로고침해 주세요.' : error}
      </p>
      <ol className="mt-2 grid gap-3">
        {questions?.map((question, index) => {
          const before = questions[index - 1];
          const after = questions[index + 1];
          return (
            <li key={question.id} className="rounded-2xl border border-line bg-surface p-4">
              <div className="flex items-center gap-2">
                <p className="text-base font-semibold mr-auto text-ink-soft">
                  {index + 1}번 · {TYPE_NAMES[question.type]}
                  {question.seconds !== null && ` · ${secondsText(question.seconds)}`}
                  {question.asked && ' · 낸 문제'}
                  {question.revoted && ' · 다시 투표함'}
                </p>
                <button
                  type="button"
                  className={SMALL}
                  aria-label={`${index + 1}번 문제 위로`}
                  disabled={busy || !before}
                  onClick={() => before && void run(() => backend.swapQuestions(code, question, before))}
                >
                  ▲
                </button>
                <button
                  type="button"
                  className={SMALL}
                  aria-label={`${index + 1}번 문제 아래로`}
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
                <button type="button" className={SMALL} disabled={busy || ended} onClick={() => start(question)}>
                  {question.asked ? '다시 시작' : '시작'}
                </button>
                <button
                  type="button"
                  className={SMALL}
                  onClick={() => {
                    setNotice(null);
                    setEditing(question.id);
                  }}
                >
                  고치기
                </button>
                <button
                  type="button"
                  className={SMALL}
                  aria-label={`${index + 1}번 문제 삭제`}
                  onClick={() => setDeleting({ kind: 'question', question })}
                >
                  삭제
                </button>
              </div>
            </li>
          );
        })}
      </ol>

      </section>

      {/* PC에서는 목록을 내려도 쓰던 문제가 옆에 남는다. */}
      <div className="mt-8 min-w-0 lg:sticky lg:top-4 lg:mt-0">
        <h2 className="mb-3 text-2xl font-bold">{target ? '문제 고치기' : '새 문제'}</h2>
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
          onStart={ended ? undefined : async (draft) => start(await backend.addQuestion(code, draft))}
        />
      </div>
      </div>

      <section className="mt-10 border-t border-line pt-6">
        <h2 className="text-2xl font-bold">정리</h2>
        <p className="mt-2 text-lg text-ink-soft">
          학생의 답은 여기서 지우기 전까지 보관됩니다. 수업이 끝나면 지워 주세요.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" className={SECONDARY} onClick={() => setDeleting({ kind: 'answers' })}>
            답 전체 삭제
          </button>
          <button
            type="button"
            className={`${SECONDARY} text-danger`}
            onClick={() => setDeleting({ kind: 'room' })}
          >
            방 삭제
          </button>
        </div>
      </section>

      {deleting?.kind === 'question' && (
        <ConfirmDelete
          title="이 문제를 지울까요?"
          confirm="문제 지우기"
          count={() => backend.countAnswers(code, deleting.question.id)}
          describe={(answers) => `"${deleting.question.text}" 문제와 받은 답 ${answers}개가 지워집니다.`}
          onConfirm={async () => {
            await backend.deleteQuestion(code, deleting.question.id);
            if (editing === deleting.question.id) setEditing(null);
          }}
          onClose={() => setDeleting(null)}
        />
      )}
      {deleting?.kind === 'edit' && (
        <ConfirmDelete
          title="받은 답을 지우고 고칠까요?"
          confirm="지우고 고치기"
          count={() => backend.countAnswers(code, deleting.question.id)}
          describe={(answers) =>
            `유형이나 보기를 바꾸면 이 문제에서 받은 답 ${answers}개가 맞지 않게 되어 지워집니다.`
          }
          onConfirm={async () => {
            await backend.updateQuestion(code, deleting.question, deleting.draft);
            finish('고쳤습니다.');
          }}
          onClose={() => setDeleting(null)}
        />
      )}
      {importing && (
        <ImportDialog
          onImport={async (drafts) => {
            await backend.addQuestions(code, drafts);
            setNotice({ at: 'list', text: `문제 ${drafts.length}개를 가져왔습니다.` });
          }}
          onClose={() => setImporting(false)}
        />
      )}
      {deleting?.kind === 'answers' && (
        <ConfirmDelete
          title="답을 모두 지울까요?"
          confirm="답 지우기"
          count={() => backend.countAnswers(code)}
          describe={(answers) => `이 방의 답 ${answers}개가 지워집니다. 문제는 그대로 남습니다.`}
          onConfirm={async () => {
            await backend.clearAnswers(code);
            setNotice({ at: 'form', text: '답을 모두 지웠습니다.' });
          }}
          onClose={() => setDeleting(null)}
        />
      )}
      {deleting?.kind === 'room' && (
        <ConfirmDelete
          title={`${code}번 방을 지울까요?`}
          confirm="방 지우기"
          count={() => backend.countAnswers(code)}
          describe={(answers) =>
            `"${room.title}" 방과 문제 ${questions?.length ?? 0}개, 받은 답 ${answers}개가 모두 지워집니다.`
          }
          onConfirm={async () => {
            await backend.deleteRoom(code);
            navigate('/host/rooms');
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </main>
  );
}
