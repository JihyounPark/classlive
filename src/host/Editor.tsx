import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { backend, type Room, type SavedQuestion } from '../data';
import { useQuestions } from '../data/hooks';
import { SECONDARY } from './buttons';
import { ConfirmDelete } from './ConfirmDelete';
import { forgetLastRoom } from './last-room';
import { QuestionForm } from './QuestionForm';
import { useAction } from './useAction';

const TYPE_NAMES = { choice: '객관식', scale: '척도', short: '주관식' };
const SMALL =
  'min-h-12 min-w-12 rounded-lg border-2 border-line bg-surface px-3 text-lg font-semibold hover:bg-accent-wash disabled:bg-track disabled:text-ink-soft';

type Deleting = { kind: 'question'; question: SavedQuestion } | { kind: 'answers' } | { kind: 'room' };

/** 문제를 미리 쓰고 순서를 정하고 정리하는 화면. 학생에게 보이지 않게 수업 전에 쓴다. */
export function Editor({ room }: { room: Room }) {
  const { code } = room;
  const { questions, failed } = useQuestions(code);
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Deleting | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { busy, error, run } = useAction();
  const navigate = useNavigate();
  const target = questions?.find((question) => question.id === editing);

  const start = (question: SavedQuestion) =>
    void run(async () => {
      await backend.startQuestion(code, question);
      navigate(`/host/${code}`);
    });

  return (
    <main className="mx-auto min-h-dvh max-w-3xl px-5 py-6">
      <div className="flex items-center justify-between gap-4">
        <p className="min-w-0 text-xl font-bold">
          {room.title} · {code}번 방
        </p>
        <Link to={`/host/${code}`} className={`${SECONDARY} flex shrink-0 items-center`}>
          입장 화면
        </Link>
      </div>

      <h1 className="mt-6 text-3xl font-bold">문제 목록</h1>
      {questions === null && !failed && <p className="mt-3 text-lg text-ink-soft">불러오는 중</p>}
      {questions?.length === 0 && (
        <p className="mt-3 text-lg text-ink-soft">아직 문제가 없습니다. 아래에서 만들어 주세요.</p>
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
              <p className="text-base font-semibold text-ink-soft">
                {index + 1}번 · {TYPE_NAMES[question.type]}
                {question.asked && ' · 낸 문제'}
              </p>
              <p className="mt-1 text-xl font-bold">{question.text}</p>
              {question.type === 'choice' && (
                <p className="mt-1 text-base text-ink-soft">{question.options.join(' / ')}</p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className={SMALL} disabled={busy} onClick={() => start(question)}>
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
            </li>
          );
        })}
      </ol>

      <div className="mt-8">
        <h2 className="mb-3 text-2xl font-bold">{target ? '문제 고치기' : '새 문제'}</h2>
        {notice && <p className="mb-3 text-lg font-semibold text-open">{notice}</p>}
        <QuestionForm
          // 고칠 문제가 바뀌면 입력란을 새로 채운다.
          key={target?.id ?? 'new'}
          code={code}
          question={target}
          onDone={(message) => {
            setNotice(message);
            setEditing(null);
          }}
          onStart={start}
        />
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
      {deleting?.kind === 'answers' && (
        <ConfirmDelete
          title="답을 모두 지울까요?"
          confirm="답 지우기"
          count={() => backend.countAnswers(code)}
          describe={(answers) => `이 방의 답 ${answers}개가 지워집니다. 문제는 그대로 남습니다.`}
          onConfirm={async () => {
            await backend.clearAnswers(code);
            setNotice('답을 모두 지웠습니다.');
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
            forgetLastRoom(code);
            navigate('/host');
          }}
          onClose={() => setDeleting(null)}
        />
      )}
    </main>
  );
}
