import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { backend, isRoomCode, SameTitleError, type RoomEntry } from '../data';
import { useLibrary, useQuestions } from '../data/hooks';
import { CARD, DANGER_LINE, FIELD, LINK, PRIMARY, SECONDARY, SMALL } from './buttons';
import { ConfirmDelete } from './ConfirmDelete';
import { ConfirmEnd } from './ConfirmStep';
import { Dialog } from './Dialog';
import { HostHeader } from './HostHeader';
import { forgetLastRoom, readLastRoom } from './last-room';
import { MoreMenu } from './MoreMenu';
import { PreviewDialog } from './PreviewDialog';
import { findSet, groupRooms, openedText, roomName, sameTitle, type RoomSet } from './room-sets';
import { Chip } from './Step';
import { useAction } from './useAction';
import { t } from '../i18n';

const COMPACT = 'min-h-12! px-4! text-lg! inline-flex items-center justify-center';

const STATES = {
  open: { tone: 'good', get label() { return t('열려 있는 방'); } },
  left: { tone: 'blue', get label() { return t('나간 방'); } },
  ended: { tone: 'plain', get label() { return t('끝난 방'); } },
} as const;

/** 이전 방: 기본틀로 분반마다 방을 새로 열고, 나간 방을 잇거나 끝내고, 결과를 본다. */
export function PreviousPage({ code }: { code: string | null }) {
  const { library, failed } = useLibrary();
  const sets = library ? groupRooms(library.rooms) : [];
  const chosen = findSet(sets, code);
  // PC에서는 고르지 않아도 가장 최근 것을 오른쪽에 보인다.
  const shown = chosen ?? sets[0];
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const deleting = sets.find(({ id }) => id === deletingId);

  useEffect(() => {
    const last = readLastRoom();
    if (last) backend.rememberRoom(last).then(forgetLastRoom, () => {});
  }, []);
  // 예전에 만든 방에 빠져 있는 상태, 문제 수, 모두 마쳤는지를 한 번 채운다.
  const filled = useRef(new Set<string>());
  useEffect(() => {
    for (const { code: old, size, state, finished } of library?.rooms ?? []) {
      if ((size !== null && (state !== 'left' || finished !== null)) || filled.current.has(old)) continue;
      filled.current.add(old);
      backend.rememberRoom(old).catch(() => {});
    }
  }, [library]);

  return (
    <div className="min-h-dvh">
      <HostHeader page="previous" />
      <main className="mx-auto grid max-w-[110rem] grid-cols-1 items-start gap-4 px-5 py-4 md:px-7 md:py-5 lg:grid-cols-[clamp(17rem,24vw,23rem)_minmax(0,1fr)]">
        <h1 className="sr-only">{t('이전 방')}</h1>
        {failed && (
          <p role="alert" className="text-lg font-semibold text-danger lg:col-span-2">{t('방 목록을 읽지 못했습니다. 화면을 새로고침해 주세요.')}</p>
        )}
        <section className={`${CARD} ${chosen ? 'max-lg:hidden' : ''}`}>
          <h2 className="text-xl font-bold">{t('기본틀')}{' '}{library && t('{1}개', sets.length)}</h2>
          {!library && !failed && <p className="mt-2 text-lg text-ink-soft">{t('불러오는 중')}</p>}
          {library && sets.length === 0 && (
            <p className="mt-2 text-lg text-ink-soft">{t('“문제 내기”에서 방을 만들면 그 문제가 기본틀로 여기에 남습니다.')}</p>
          )}
          <ul aria-label={t('기본틀')} className="mt-3 grid grid-cols-1 gap-2.5">
            {sets.map((set) => (
              <li key={set.id} className="flex items-center gap-2">
                <Link
                  to={`/host/previous/${set.id}`}
                  aria-current={set === shown ? 'true' : undefined}
                  className="min-w-0 flex-1 rounded-xl border-2 border-line px-4 py-2.5 hover:bg-accent-wash lg:aria-[current]:border-accent lg:aria-[current]:bg-accent-wash"
                >
                  <span className="block text-lg leading-snug font-bold">{set.title}</span>
                  <span className="block text-base text-ink-soft">
                    {set.size !== null && t('문제 {1}개 · ', set.size)}
                    {t('연 방 {1}개', set.rooms.length)}
                  </span>
                </Link>
                <button
                  type="button"
                  aria-label={t('{1} 기본틀 삭제', set.title)}
                  className={`${SMALL} shrink-0 text-danger`}
                  onClick={() => setDeletingId(set.id)}
                >{t('삭제')}</button>
              </li>
            ))}
          </ul>
          <OpenByCode />
        </section>
        {shown && <SetDetail key={shown.id} set={shown} className={chosen ? '' : 'max-lg:hidden'} />}
      </main>
      {deleting && <DeleteSet set={deleting} onClose={() => setDeletingId(null)} />}
    </div>
  );
}

/** 목록에 없는 방을 번호로 연다. 한 번 열면 목록에 나타난다. */
function OpenByCode() {
  const [code, setCode] = useState('');
  const navigate = useNavigate();
  function open(event: FormEvent) {
    event.preventDefault();
    navigate(`/host/${code}`);
  }
  return (
    <details className="mt-3">
      <summary className="min-h-12 cursor-pointer py-2 text-lg font-semibold text-accent-deep">{t('번호로 열기')}</summary>
      <form className="flex gap-2" onSubmit={open}>
        <input
          aria-label={t('목록에 없는 방 번호')}
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
          inputMode="numeric"
          autoComplete="off"
          placeholder={t('방 번호')}
          className={`${FIELD} h-14 min-w-0 flex-1`}
        />
        <button type="submit" disabled={!isRoomCode(code)} className={`${SECONDARY} shrink-0 px-5!`}>{t('열기')}</button>
      </form>
      <p className="mt-2 text-base text-ink-soft">{t('한 번 열면 다음부터 위 목록에 나타납니다.')}</p>
    </details>
  );
}

/** 기본틀과, 그 기본틀로 연 방을 모두 지운다. */
function DeleteSet({ set, onClose }: { set: RoomSet; onClose: () => void }) {
  const navigate = useNavigate();
  const codes = set.rooms.map(({ code }) => code);
  const open = set.rooms.filter(({ state }) => state === 'open').length;
  return (
    <ConfirmDelete
      title={t('"{1}" 기본틀을 지울까요?', set.title)}
      confirm={t('기본틀 지우기')}
      count={async () =>
        (await Promise.all(codes.map((code) => backend.countAnswers(code)))).reduce((sum, n) => sum + n, 0)
      }
      describe={(answers) =>
        [
          t('이 기본틀로 연 방 {1}개와 받은 답 {2}개, 결과가 모두 지워집니다.', codes.length, answers),
          open > 0 && t('열려 있는 방 {1}개도 닫힙니다.', open),
          t('“문제 만들기”에 있는 문제는 그대로 남습니다.'),
        ]
          .filter(Boolean)
          .join(' ')
      }
      onConfirm={async () => {
        for (const code of codes) await backend.deleteRoom(code);
        navigate('/host/previous');
      }}
      onClose={onClose}
    />
  );
}

/** 기본틀의 문제를 정답까지 보기만 한다. */
function SetPreview({ code, onClose }: { code: string; onClose: () => void }) {
  const { questions, failed } = useQuestions(code);
  if (questions?.length) return <PreviewDialog questions={questions} onClose={onClose} />;
  return (
    <Dialog label={t('문제 미리보기')} onClose={onClose}>
      <p role={failed ? 'alert' : undefined} className="text-lg">
        {failed
          ? t('문제를 읽지 못했습니다. 창을 닫고 다시 눌러 주세요.')
          : questions
            ? t('이 기본틀에는 문제가 없습니다.')
            : t('불러오는 중')}
      </p>
      <button type="button" className={`${SECONDARY} mt-6`} onClick={onClose}>{t('닫기')}</button>
    </Dialog>
  );
}

type Asking =
  | { kind: 'copy' | 'preview' | 'rename-set' | 'delete-set' }
  | { kind: 'rename' | 'end' | 'clear' | 'delete'; room: RoomEntry };

function SetDetail({ set, className }: { set: RoomSet; className: string }) {
  const navigate = useNavigate();
  const [asking, setAsking] = useState<Asking | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { busy, error, run } = useAction();
  const close = () => setAsking(null);
  const ask = (next: Asking) => {
    setNotice(null);
    setAsking(next);
  };
  const original = set.rooms.at(-1)!;

  function dialog(): ReactNode {
    if (!asking) return null;
    if (asking.kind === 'copy') {
      return (
        <NameDialog
          title={t('새로 열기')}
          text={t('같은 문제로 방을 하나 더 엽니다. 학생이 입장할 번호가 새로 나오고, 이미 연 방들은 그대로 있습니다.')}
          label={t('방 이름 (분반)')}
          placeholder={t('예: 가반')}
          note={t('비워 두면 연 날짜와 시각이 이름이 됩니다. 학생에게는 보이지 않습니다.')}
          confirm={t('방 열기')}
          onSave={async (name) => navigate(`/host/${await backend.openCopy(set.id, name)}`)}
          onClose={close}
        />
      );
    }
    if (asking.kind === 'preview') return <SetPreview code={original.code} onClose={close} />;
    if (asking.kind === 'rename-set') {
      return (
        <NameDialog
          title={t('이름 바꾸기')}
          text={t('이 기본틀로 연 모든 방의 제목이 함께 바뀝니다. 학생 화면에도 보이는 이름입니다.')}
          label={t('기본틀 이름')}
          value={set.title}
          required
          confirm={t('바꾸기')}
          onSave={(title) => backend.renameSet(set.id, title)}
          onClose={close}
        />
      );
    }
    if (asking.kind === 'delete-set') return <DeleteSet set={set} onClose={close} />;
    if (!('room' in asking)) return null;
    const { room } = asking;
    const { code } = room;
    if (asking.kind === 'rename') {
      return (
        <NameDialog
          title={t('이름 바꾸기')}
          label={t('방 이름 (분반)')}
          placeholder={t('예: 가반')}
          value={room.name}
          note={t('비워 두면 연 날짜와 시각이 이름이 됩니다. 학생에게는 보이지 않습니다.')}
          confirm={t('바꾸기')}
          onSave={(name) => backend.renameCopy(code, name)}
          onClose={close}
        />
      );
    }
    if (asking.kind === 'end') return <ConfirmEnd onConfirm={() => backend.endRoom(code)} onClose={close} />;
    if (asking.kind === 'clear') {
      return (
        <ConfirmDelete
          title={t('답을 모두 지울까요?')}
          confirm={t('답 지우기')}
          count={() => backend.countAnswers(code)}
          describe={(answers) =>
            t('{1} 방의 답 {2}개와 학생 참여 기록이 지워집니다. 문제는 그대로 남습니다.', roomName(room), answers)
          }
          onConfirm={async () => {
            await backend.clearAnswers(code);
            setNotice(t('답을 모두 지웠습니다.'));
          }}
          onClose={close}
        />
      );
    }
    return (
      <ConfirmDelete
        title={t('{1} 방을 지울까요?', roomName(room))}
        confirm={t('방 지우기')}
        count={() => backend.countAnswers(code)}
        describe={(answers) => `${t('이 방의 문제와 받은 답 {1}개가 모두 지워집니다.', answers)} ${
            set.rooms.length === 1
              ? t('이 기본틀로 연 마지막 방이라 기본틀도 함께 지워집니다.')
              : t('다른 방은 그대로 남습니다.')
          }`}
        onConfirm={async () => {
          await backend.deleteRoom(code);
          if (set.rooms.length === 1) navigate('/host/previous');
        }}
        onClose={close}
      />
    );
  }

  return (
    <section aria-label={set.title} className={`${CARD} lg:p-6 ${className}`}>
      <Link to="/host/previous" className={`${LINK} inline-flex items-center lg:hidden`}>{t('← 목록으로')}</Link>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 basis-60">
          <h2 className="text-2xl leading-snug font-bold">{set.title}</h2>
          <p className="flex items-center gap-3 text-lg text-ink-soft">
            {set.size !== null && t('문제 {1}개', set.size)}
            <button type="button" className={`${LINK} min-h-10!`} onClick={() => ask({ kind: 'preview' })}>{t('문제 보기')}</button>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to={`/host/previous/${set.id}/results`} className={`${SECONDARY} ${COMPACT}`}>{t('모든 결과 보기')}</Link>
          <button type="button" className={`${PRIMARY} ${COMPACT}`} onClick={() => ask({ kind: 'copy' })}>{t('새로 열기')}</button>
          <MoreMenu label={t('이 기본틀의 다른 메뉴')}>
            <button type="button" onClick={() => ask({ kind: 'rename-set' })}>{t('이름 바꾸기')}</button>
            <button type="button" className="text-danger" onClick={() => ask({ kind: 'delete-set' })}>{t('기본틀 삭제')}</button>
          </MoreMenu>
        </div>
      </div>
      <p className="mt-4 text-lg">
        <strong>{t('이 기본틀로 연 방 {1}개', set.rooms.length)}</strong>{' '}
        <span className="text-base text-ink-soft">{t('같은 문제로 분반마다 하나씩 열 수 있습니다.')}</span>
      </p>
      {notice && (
        <p role="status" className="mt-2 text-lg font-semibold text-open">
          {notice}
        </p>
      )}
      <p role="alert" className="mt-2 text-lg font-semibold text-danger empty:hidden">
        {error}
      </p>
      <ul aria-label={t('이 기본틀로 연 방')} className="mt-3 divide-y divide-line border-t border-line max-lg:grid max-lg:gap-3 max-lg:divide-y-0 max-lg:border-0">
        {set.rooms.map((room) => {
          const { tone, label } = STATES[room.state];
          return (
            <li
              key={room.code}
              className="flex flex-wrap items-center gap-x-5 gap-y-2 py-3 max-lg:rounded-xl max-lg:border-2 max-lg:border-line max-lg:px-4"
            >
              <div className="flex min-w-0 flex-1 basis-80 flex-wrap items-center gap-x-5 gap-y-1">
                <h3 className="min-w-24 text-lg font-bold">{roomName(room)}</h3>
                <Chip tone={tone}>{label}</Chip>
                <p className="text-base leading-snug text-ink-soft">
                  {room.name && <span className="block text-ink">{openedText(room)}</span>}
                  {room.joined !== null && room.state !== 'open' && t('{1}명 참여 · ', room.joined)}{t('입장 번호')}{' '}{room.code}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 max-lg:w-full">
                {room.state === 'left' && room.finished === false && (
                  <button
                    type="button"
                    className={`${PRIMARY} ${COMPACT}`}
                    disabled={busy}
                    onClick={() =>
                      void run(
                        async () => {
                          await backend.resumeRoom(room.code);
                          navigate(`/host/${room.code}`);
                        },
                        () => t('방을 열지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.'),
                      )
                    }
                  >{t('이어서 다시 열기')}</button>
                )}
                {room.state === 'open' && (
                  <Link to={`/host/${room.code}`} className={`${PRIMARY} ${COMPACT}`}>{t('들어가기')}</Link>
                )}
                <Link
                  to={`/host/previous/${set.id}/results?room=${room.code}`}
                  className={`${SECONDARY} ${COMPACT}`}
                >{t('결과 보기')}</Link>
                {room.state !== 'ended' && (
                  <button
                    type="button"
                    className={`${DANGER_LINE} ${COMPACT}`}
                    onClick={() => ask({ kind: 'end', room })}
                  >{t('방 끝내기')}</button>
                )}
                <span className="max-lg:ml-auto">
                  <MoreMenu label={t('{1} 다른 메뉴', roomName(room))}>
                    <button type="button" onClick={() => ask({ kind: 'rename', room })}>{t('이름 바꾸기')}</button>
                    <button type="button" onClick={() => ask({ kind: 'clear', room })}>{t('답 전체 삭제')}</button>
                    <button type="button" className="text-danger" onClick={() => ask({ kind: 'delete', room })}>{t('방 삭제')}</button>
                  </MoreMenu>
                </span>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-base text-ink-soft">{t('학생의 답은 지우기 전까지 보관됩니다. 더 볼 일이 없으면 ⋯ 메뉴에서 지워 주세요.')}</p>
      {dialog()}
    </section>
  );
}

function NameDialog({
  title,
  text,
  label,
  value = '',
  placeholder,
  note,
  required = false,
  confirm,
  onSave,
  onClose,
}: {
  title: string;
  text?: string;
  label: string;
  value?: string;
  placeholder?: string;
  note?: string;
  required?: boolean;
  confirm: string;
  onSave: (name: string) => Promise<void> | void;
  onClose: () => void;
}) {
  const [name, setName] = useState(value);
  const { busy, error, run } = useAction();
  return (
    <Dialog label={title} onClose={() => !busy && onClose()} className="max-w-lg">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void run(async () => {
            await onSave(name.trim());
            onClose();
          }, (reason) =>
            reason instanceof SameTitleError ? sameTitle() : t('저장하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.'),
          );
        }}
      >
        <h2 className="text-2xl font-bold">{title}</h2>
        {text && <p className="mt-3 text-lg">{text}</p>}
        <label className="mt-4 block text-lg font-semibold">
          {label}
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={40}
            autoComplete="off"
            placeholder={placeholder}
            className={`${FIELD} mt-2 h-14`}
          />
        </label>
        {note && <p className="mt-2 text-base text-ink-soft">{note}</p>}
        <p role="alert" className="mt-2 text-lg font-semibold text-danger empty:hidden">
          {error}
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" className={SECONDARY} disabled={busy} onClick={onClose}>{t('취소')}</button>
          <button type="submit" className={PRIMARY} disabled={busy || (required && !name.trim())}>
            {confirm}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
