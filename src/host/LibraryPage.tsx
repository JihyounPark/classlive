import { useState } from 'react';
import { Link } from 'react-router';
import { backend, type LibraryQuestion, type QuestionGroup } from '../data';
import { useLibrary } from '../data/hooks';
import { Brand } from './Brand';
import { PRIMARY, SECONDARY, SMALL } from './buttons';
import { ConfirmDelete } from './ConfirmDelete';
import { GroupForm } from './GroupForm';
import { optionSummary, TYPE_NAMES } from './question-types';
import { QuestionForm } from './QuestionForm';
import { ViewSwitch } from './ViewSwitch';

const TABS = [
  { value: 'questions', label: '문제' },
  { value: 'groups', label: '문제 그룹' },
] as const;
const CARD = 'rounded-2xl border border-line bg-surface p-4';

type Deleting =
  | { kind: 'question'; question: LibraryQuestion }
  | { kind: 'group'; group: QuestionGroup };

/** 문제 만들기: 방과 상관없이 문제와 문제 그룹을 준비한다. */
export function LibraryPage() {
  const { library, failed } = useLibrary();
  const [tab, setTab] = useState<(typeof TABS)[number]['value']>('questions');
  /** 고치는 문제나 그룹의 id, 새로 쓰는 중이면 'new' */
  const [editing, setEditing] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Deleting | null>(null);
  const [notice, setNotice] = useState('');

  function edit(id: string | null, message = '') {
    setEditing(id);
    setNotice(message);
  }

  const actions = (id: string, name: string, target: Deleting) => (
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" className={SMALL} aria-label={`${name} 고치기`} onClick={() => edit(id)}>
        고치기
      </button>
      <button
        type="button"
        className={SMALL}
        aria-label={`${name} 삭제`}
        onClick={() => setDeleting(target)}
      >
        삭제
      </button>
    </div>
  );

  function questionList({ questions }: { questions: LibraryQuestion[] }) {
    return (
      <>
        {editing === 'new' ? (
          <QuestionForm
            onSave={async (draft) => {
              await backend.saveLibraryQuestion(draft);
              setNotice('저장했습니다. 다음 문제를 이어서 쓸 수 있습니다.');
            }}
            onCancel={() => edit(null)}
          />
        ) : (
          <button type="button" className={`${PRIMARY} w-full`} onClick={() => edit('new')}>
            문제 출제
          </button>
        )}
        <h2 className="mt-8 text-2xl font-bold">이미 출제한 문제 {questions.length}개</h2>
        {questions.length === 0 && (
          <p className="mt-3 text-lg text-ink-soft">
            아직 없습니다. 위의 문제 출제를 눌러 첫 문제를 써 주세요.
          </p>
        )}
        <ul className="mt-3 grid gap-3">
          {questions.map((question) => (
            <li key={question.id} className={editing === question.id ? '' : CARD}>
              {editing === question.id ? (
                <QuestionForm
                  question={question}
                  onSave={async (draft) => {
                    await backend.saveLibraryQuestion(draft, question.id);
                    edit(null, '고쳤습니다. 이미 만든 방의 문제는 바뀌지 않습니다.');
                  }}
                  onCancel={() => edit(null)}
                />
              ) : (
                <>
                  <p className="text-base font-semibold text-ink-soft">{TYPE_NAMES[question.type]}</p>
                  <p className="mt-1 text-xl font-bold">{question.text}</p>
                  {question.type === 'choice' && (
                    <p className="mt-1 text-base text-ink-soft">{optionSummary(question)}</p>
                  )}
                  {actions(question.id, question.text, { kind: 'question', question })}
                </>
              )}
            </li>
          ))}
        </ul>
      </>
    );
  }

  function groupList({ questions, groups }: { questions: LibraryQuestion[]; groups: QuestionGroup[] }) {
    const form = (group?: QuestionGroup) => (
      <GroupForm
        group={group}
        questions={questions}
        onSave={async (saved) => {
          await backend.saveGroup(saved, group?.id);
          edit(null, '그룹을 저장했습니다. 문제 내기에서 고를 수 있습니다.');
        }}
        onCancel={() => edit(null)}
      />
    );
    if (questions.length === 0) {
      return (
        <p className="text-lg text-ink-soft">
          그룹은 만들어 둔 문제를 묶은 것입니다. 문제 탭에서 문제를 먼저 써 주세요.
        </p>
      );
    }
    return (
      <>
        {editing === 'new' ? (
          form()
        ) : (
          <button type="button" className={`${PRIMARY} w-full`} onClick={() => edit('new')}>
            그룹 만들기
          </button>
        )}
        <h2 className="mt-8 text-2xl font-bold">만들어 둔 그룹 {groups.length}개</h2>
        {groups.length === 0 && (
          <p className="mt-3 text-lg text-ink-soft">
            한 수업에 함께 낼 문제를 묶어 두면 방을 만들 때 한 번에 고를 수 있습니다.
          </p>
        )}
        <ul className="mt-3 grid gap-3">
          {groups.map((group) => (
            <li key={group.id} className={editing === group.id ? '' : CARD}>
              {editing === group.id ? (
                form(group)
              ) : (
                <>
                  <p className="text-xl font-bold">{group.title}</p>
                  <ol className="mt-1 text-base text-ink-soft">
                    {group.questionIds.map((id, index) => (
                      <li key={id}>
                        {index + 1}. {questions.find((question) => question.id === id)?.text}
                      </li>
                    ))}
                  </ol>
                  {group.questionIds.length === 0 && (
                    <p className="mt-1 text-base text-ink-soft">
                      들어 있던 문제가 모두 지워졌습니다. 고치기를 눌러 문제를 넣어 주세요.
                    </p>
                  )}
                  {actions(group.id, group.title, { kind: 'group', group })}
                </>
              )}
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <main className="mx-auto min-h-dvh max-w-3xl px-5 py-6">
      <div className="flex items-center justify-between gap-4">
        <Brand />
        <Link to="/host/rooms" className={`${SECONDARY} flex shrink-0 items-center`}>
          문제 내기로 가기
        </Link>
      </div>
      <div className="mt-6 mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">문제 만들기</h1>
        <ViewSwitch
          label="목록"
          options={TABS}
          value={tab}
          onChange={(next) => {
            setTab(next);
            edit(null);
          }}
        />
      </div>
      {failed && (
        <p role="alert" className="mb-3 text-lg font-semibold text-danger">
          문제를 읽지 못했습니다. 화면을 새로고침해 주세요.
        </p>
      )}
      {notice && (
        <p role="status" className="mb-3 text-lg font-semibold text-open">
          {notice}
        </p>
      )}
      {!library && !failed && <p className="text-lg text-ink-soft">불러오는 중</p>}
      {library && (tab === 'questions' ? questionList(library) : groupList(library))}

      {deleting?.kind === 'question' && (
        <ConfirmDelete
          title="이 문제를 지울까요?"
          confirm="문제 지우기"
          describe={() =>
            `"${deleting.question.text}" 문제가 목록과 문제 그룹에서 지워집니다. 이미 만든 방의 문제와 답은 그대로입니다.`
          }
          onConfirm={() => backend.deleteLibraryQuestion(deleting.question.id)}
          onClose={() => setDeleting(null)}
        />
      )}
      {deleting?.kind === 'group' && (
        <ConfirmDelete
          title="이 그룹을 지울까요?"
          confirm="그룹 지우기"
          describe={() => `"${deleting.group.title}" 그룹이 지워집니다. 안에 든 문제는 남습니다.`}
          onConfirm={() => backend.deleteGroup(deleting.group.id)}
          onClose={() => setDeleting(null)}
        />
      )}
    </main>
  );
}
