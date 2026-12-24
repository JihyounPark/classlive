import { useRef, useState } from 'react';
import { backend, type LibraryQuestion, type QuestionGroup } from '../data';
import { useLibrary } from '../data/hooks';
import { useWide } from '../ui/useMedia';
import { secondsText } from '../ui/time';
import { PRIMARY, SECONDARY, SMALL } from './buttons';
import { ConfirmDelete } from './ConfirmDelete';
import { Dialog } from './Dialog';
import { GroupForm } from './GroupForm';
import { HostHeader } from './HostHeader';
import { optionSummary, TYPE_NAMES } from './question-types';
import { QuestionForm } from './QuestionForm';
import { ViewSwitch } from './ViewSwitch';
import { t } from '../i18n';

const TABS = [
  { value: 'questions', get label() { return t('문제'); } },
  { value: 'groups', get label() { return t('문제 그룹'); } },
] as const;
/** 목록에 함께 적는 유형과 풀이 시간 */
const kind = ({ type, seconds }: LibraryQuestion) =>
  TYPE_NAMES[type] + (seconds === null ? '' : ` · ${secondsText(seconds)}`);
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
  /** 새 그룹을 저장할 때마다 입력란을 비운다. */
  const [saves, setSaves] = useState(0);
  const wide = useWide();
  const dirty = useRef(false);
  const onDirty = (next: boolean) => {
    dirty.current = next;
  };
  /** 쓰던 내용을 버려도 되는지 묻는 동안, 하려던 일 */
  const [leaving, setLeaving] = useState<(() => void) | null>(null);
  const guard = (action: () => void) => (dirty.current ? setLeaving(() => action) : action());

  function edit(id: string | null, message = '') {
    setEditing(id);
    setNotice(message);
  }

  const actions = (id: string, name: string, target: Deleting) => (
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" className={SMALL} aria-label={t('{1} 고치기', name)} onClick={() => guard(() => edit(id))}>{t('고치기')}</button>
      <button
        type="button"
        className={SMALL}
        aria-label={t('{1} 삭제', name)}
        onClick={() => setDeleting(target)}
      >{t('삭제')}</button>
    </div>
  );

  function questionList({ questions }: { questions: LibraryQuestion[] }) {
    return (
      <>
        {editing === 'new' ? (
          <QuestionForm
            onDirty={onDirty}
            onSave={async (draft) => {
              await backend.saveLibraryQuestion(draft);
              setNotice(t('저장했습니다. 다음 문제를 이어서 쓸 수 있습니다.'));
            }}
            onCancel={() => edit(null)}
          />
        ) : (
          <button type="button" className={`${PRIMARY} w-full`} onClick={() => edit('new')}>{t('문제 출제')}</button>
        )}
        <h2 className="mt-8 text-2xl font-bold">{t('이미 출제한 문제 {1}개', questions.length)}</h2>
        {questions.length === 0 && (
          <p className="mt-3 text-lg text-ink-soft">{t('아직 없습니다. 위의 문제 출제를 눌러 첫 문제를 써 주세요.')}</p>
        )}
        <ul className="mt-3 grid gap-3">
          {questions.map((question) => (
            <li key={question.id} className={editing === question.id ? '' : CARD}>
              {editing === question.id ? (
                <QuestionForm
                  question={question}
                  onDirty={onDirty}
                  onSave={async (draft) => {
                    await backend.saveLibraryQuestion(draft, question.id);
                    edit(null, t('고쳤습니다. 이미 만든 방의 문제는 바뀌지 않습니다.'));
                  }}
                  onCancel={() => edit(null)}
                />
              ) : (
                <>
                  <p className="text-base font-semibold text-ink-soft">{kind(question)}</p>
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
        onDirty={onDirty}
        onSave={async (saved) => {
          await backend.saveGroup(saved, group?.id);
          edit(null, t('그룹을 저장했습니다. 문제 내기에서 고를 수 있습니다.'));
        }}
        onCancel={() => edit(null)}
      />
    );
    if (questions.length === 0) {
      return (
        <p className="text-lg text-ink-soft">{t('그룹은 만들어 둔 문제를 묶은 것입니다. 문제 탭에서 문제를 먼저 써 주세요.')}</p>
      );
    }
    return (
      <>
        {editing === 'new' ? (
          form()
        ) : (
          <button type="button" className={`${PRIMARY} w-full`} onClick={() => edit('new')}>{t('그룹 만들기')}</button>
        )}
        <h2 className="mt-8 text-2xl font-bold">{t('만들어 둔 그룹 {1}개', groups.length)}</h2>
        {groups.length === 0 && (
          <p className="mt-3 text-lg text-ink-soft">{t('한 수업에 함께 낼 문제를 묶어 두면 방을 만들 때 한 번에 고를 수 있습니다.')}</p>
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
                    <p className="mt-1 text-base text-ink-soft">{t('들어 있던 문제가 모두 지워졌습니다. 고치기를 눌러 문제를 넣어 주세요.')}</p>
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

  const tabs = (
    <ViewSwitch
      label={t('목록')}
      options={TABS}
      value={tab}
      onChange={(next) =>
        guard(() => {
          setTab(next);
          edit(null);
        })
      }
    />
  );
  const status = (
    <>
      {failed && (
        <p role="alert" className="mb-3 text-lg font-semibold text-danger">{t('문제를 읽지 못했습니다. 화면을 새로고침해 주세요.')}</p>
      )}
      {notice && (
        <p role="status" className="mb-3 text-lg font-semibold text-open">
          {notice}
        </p>
      )}
      {!library && !failed && <p className="text-lg text-ink-soft">{t('불러오는 중')}</p>}
    </>
  );
  const dialogs = (
    <>
      {deleting?.kind === 'question' && (
        <ConfirmDelete
          title={t('이 문제를 지울까요?')}
          confirm={t('문제 지우기')}
          describe={() =>
            t('"{1}" 문제가 목록과 문제 그룹에서 지워집니다. 이미 만든 방의 문제와 답은 그대로입니다.', deleting.question.text)
          }
          onConfirm={async () => {
            await backend.deleteLibraryQuestion(deleting.question.id);
            if (editing === deleting.question.id) edit(null);
          }}
          onClose={() => setDeleting(null)}
        />
      )}
      {deleting?.kind === 'group' && (
        <ConfirmDelete
          title={t('이 그룹을 지울까요?')}
          confirm={t('그룹 지우기')}
          describe={() => t('"{1}" 그룹이 지워집니다. 안에 든 문제는 남습니다.', deleting.group.title)}
          onConfirm={async () => {
            await backend.deleteGroup(deleting.group.id);
            if (editing === deleting.group.id) edit(null);
          }}
          onClose={() => setDeleting(null)}
        />
      )}
      {leaving && (
        <Dialog label={t('저장하지 않은 내용')} onClose={() => setLeaving(null)}>
          <h2 className="text-2xl font-bold">{t('저장하지 않은 내용이 있습니다')}</h2>
          <p className="mt-3 text-lg">{t('다른 것을 열면 지금 쓰던 내용이 사라집니다.')}</p>
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button
              type="button"
              className={SECONDARY}
              onClick={() => {
                leaving();
                setLeaving(null);
              }}
            >{t('버리고 열기')}</button>
            <button type="button" className={PRIMARY} onClick={() => setLeaving(null)}>{t('계속 쓰기')}</button>
          </div>
        </Dialog>
      )}
    </>
  );

  if (!wide) {
    return (
      <div className="min-h-dvh">
        <HostHeader page="questions" />
        <main className="mx-auto max-w-3xl px-5 py-3">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-3xl font-bold">{t('문제 만들기')}</h1>
            {tabs}
          </div>
          {status}
          {library && (tab === 'questions' ? questionList(library) : groupList(library))}
          {dialogs}
        </main>
      </div>
    );
  }

  // PC: 왼쪽 목록에서 고르고 가운데에서 고친다. 고른 것이 없으면 새로 쓴다.
  const { questions = [], groups = [] } = library ?? {};
  const isGroup = tab === 'groups';
  const question = questions.find(({ id }) => id === editing);
  const group = groups.find(({ id }) => id === editing);
  const rows = isGroup
    ? groups.map(({ id, title, questionIds }) => ({ id, name: title, note: t('문제 {1}개', questionIds.length) }))
    : questions.map((item) => ({ id: item.id, name: item.text, note: kind(item) }));
  const remove = (label: string, target: Deleting) => (
    <button
      type="button"
      className={`${SECONDARY} ml-auto px-5 text-danger`}
      onClick={() => setDeleting(target)}
    >
      {label}
    </button>
  );
  const pane = isGroup ? (
    questions.length === 0 ? (
      <p className="text-lg text-ink-soft">{t('그룹은 만들어 둔 문제를 묶은 것입니다. 문제 탭에서 문제를 먼저 써 주세요.')}</p>
    ) : (
      <GroupForm
        key={`${group?.id ?? 'new'}:${saves}`}
        group={group}
        questions={questions}
        onDirty={onDirty}
        onSave={async (saved) => {
          await backend.saveGroup(saved, group?.id);
          setSaves(saves + 1);
          edit(null, t('그룹을 저장했습니다. 문제 내기에서 고를 수 있습니다.'));
        }}
        onCancel={group && (() => guard(() => edit(null)))}
        extra={group && remove(t('이 그룹 삭제'), { kind: 'group', group })}
      />
    )
  ) : (
    <QuestionForm
      key={question?.id ?? 'new'}
      question={question}
      preview
      onDirty={onDirty}
      onSave={async (draft) => {
        await backend.saveLibraryQuestion(draft, question?.id);
        edit(
          null,
          question
            ? t('고쳤습니다. 이미 만든 방의 문제는 바뀌지 않습니다.')
            : t('저장했습니다. 다음 문제를 이어서 쓸 수 있습니다.'),
        );
      }}
      onCancel={question && (() => guard(() => edit(null)))}
      extra={question && remove(t('이 문제 삭제'), { kind: 'question', question })}
    />
  );

  return (
    <div className="flex h-dvh flex-col">
      <HostHeader page="questions" />
      <main className="grid min-h-0 flex-1 grid-cols-[clamp(17rem,24vw,24rem)_minmax(0,1fr)]">
        <h1 className="sr-only">{t('문제 만들기')}</h1>
        <section className="flex min-h-0 flex-col border-r border-line bg-surface p-5">
          {tabs}
          <button type="button" className={`${PRIMARY} mt-3`} onClick={() => guard(() => edit(null))}>
            {isGroup ? t('새 그룹 만들기') : t('새 문제 쓰기')}
          </button>
          <h2 className="mt-4 text-lg font-semibold text-ink-soft">
            {isGroup ? t('만들어 둔 그룹 {1}개', groups.length) : t('만들어 둔 문제 {1}개', questions.length)}
          </h2>
          <ul
            aria-label={isGroup ? t('만들어 둔 그룹') : t('만들어 둔 문제')}
            className="-mx-2 mt-2 grid min-h-0 flex-1 auto-rows-max grid-cols-1 gap-2 overflow-y-auto px-2 py-1"
          >
            {rows.map(({ id, name, note }) => (
              <li key={id}>
                <button
                  type="button"
                  aria-current={id === editing}
                  onClick={() => id !== editing && guard(() => edit(id))}
                  className="w-full rounded-xl border-2 border-line bg-surface px-4 py-2.5 text-left hover:bg-accent-wash aria-[current=true]:border-accent aria-[current=true]:bg-accent-wash"
                >
                  <span className="block text-base text-ink-soft">{note}</span>
                  <span className="line-clamp-3 text-lg leading-snug font-bold">{name}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
        <section className="min-h-0 min-w-0 overflow-y-auto px-7 py-5">
          <div className="mx-auto max-w-[80rem]">
            <h2 className="mb-4 text-3xl font-bold">
              {isGroup ? (group ? t('그룹 고치기') : t('새 그룹')) : question ? t('문제 고치기') : t('새 문제')}
            </h2>
            {status}
            {library && pane}
          </div>
        </section>
        {dialogs}
      </main>
    </div>
  );
}
