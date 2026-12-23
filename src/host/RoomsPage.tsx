import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { backend, DEFAULT_SETTINGS, isRoomCode, type RoomSettings } from '../data';
import { useLibrary } from '../data/hooks';
import { FIELD, PRIMARY, SECONDARY } from './buttons';
import { HostHeader } from './HostHeader';
import { forgetLastRoom, readLastRoom } from './last-room';
import { listedQuestions } from './pick';
import { PreviewDialog } from './PreviewDialog';
import { GroupPicker, PickedRows } from './QuestionPicker';
import { SettingsFields } from './SettingsFields';
import { useAction } from './useAction';
import { usePicks } from './usePicks';

const SHOWN_ROOMS = 6;
const CARD = 'min-w-0 rounded-3xl border border-line bg-surface p-5';
const LINK = 'min-h-12 text-lg font-semibold text-accent-deep underline underline-offset-4';
const HIDE_KEY = 'classlive:hide-questions';
const SETTINGS_KEY = 'classlive:room-settings';
const day = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric' });

/** 마지막에 고른 진행 방식을 다음 방에도 쓴다. */
function readSettings(): RoomSettings {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') as Partial<RoomSettings> | null;
    return { once: saved?.once === true, auto: saved?.auto === true };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** 문제 내기: 만들어 둔 문제를 골라 방을 만들거나, 쓰던 방을 다시 연다. */
export function RoomsPage() {
  const { library, failed } = useLibrary();
  const [title, setTitle] = useState('');
  const { picks, setPicks, times, setTime, forgetTime, picked } = usePicks(library);
  const [settings, setSettings] = useState(readSettings);
  const [hidden, setHidden] = useState(() => localStorage.getItem(HIDE_KEY) === 'yes');
  const [previewing, setPreviewing] = useState(false);
  const [code, setCode] = useState('');
  const [showAll, setShowAll] = useState(false);
  const navigate = useNavigate();
  const { busy, error, run } = useAction();

  useEffect(() => {
    const last = readLastRoom();
    if (last) backend.rememberRoom(last).then(forgetLastRoom, () => {});
  }, []);

  const listed = library ? listedQuestions(library, picks) : [];
  // 이름을 쓰지 않으면 처음 고른 그룹의 이름을 쓴다.
  const groupTitle = library?.groups.find((group) => group.id === picks.groups[0])?.title;
  const name = title.trim() || groupTitle || '';
  const rooms = library?.rooms ?? [];

  function hide(next: boolean) {
    localStorage.setItem(HIDE_KEY, next ? 'yes' : 'no');
    setHidden(next);
  }

  function choose(next: RoomSettings) {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    setSettings(next);
  }

  function create(event: FormEvent) {
    event.preventDefault();
    void run(
      async () => navigate(`/host/${await backend.createRoom(name, picked, settings)}`),
      () => '방을 만들지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.',
    );
  }

  function open(event: FormEvent) {
    event.preventDefault();
    navigate(`/host/${code}`);
  }

  return (
    <div className="min-h-dvh">
      <HostHeader page="rooms" />
      {/* 휴대폰에서는 방 만들기를 먼저 보이고 쓰던 방은 맨 아래에 둔다. */}
      <main className="mx-auto max-w-[110rem] px-5 py-3 md:px-7 md:py-5">
        <h1 className="mb-3 text-3xl font-bold md:sr-only">문제 내기</h1>
        {failed && (
          <p role="alert" className="mb-3 text-lg font-semibold text-danger">
            만들어 둔 문제와 방을 읽지 못했습니다. 화면을 새로고침해 주세요.
          </p>
        )}
        <form
          id="make"
          onSubmit={create}
          className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[clamp(17rem,24vw,24rem)_minmax(0,1fr)] xl:grid-cols-[clamp(17rem,22vw,24rem)_minmax(0,1fr)_clamp(19rem,24vw,26rem)] xl:gap-5"
        >
          <fieldset className={`${CARD} lg:col-start-1 lg:row-start-1`} disabled={busy}>
            <legend className="float-left mb-3 w-full text-xl font-bold">1. 문제 그룹 고르기</legend>
            <div className="clear-both">
              {library && (
                <GroupPicker library={library} picks={picks} hidden={hidden} onChange={setPicks} />
              )}
              {!library && !failed && <p className="text-lg text-ink-soft">불러오는 중</p>}
            </div>
          </fieldset>

          <section className={`${CARD} lg:col-start-2 lg:row-start-1 lg:row-end-3 xl:row-end-4`}>
            <div className="flex flex-wrap items-center justify-between gap-x-4">
              <h2 className="text-xl font-bold">
                2. 낼 문제 고르기 {listed.length > 0 && <span className="text-accent-deep">{picked.length}개</span>}
              </h2>
              {listed.length > 0 && (
                <div className="flex items-center gap-4">
                  <button type="button" className={LINK} onClick={() => hide(!hidden)}>
                    {hidden ? '내용 보이기' : '내용 가리기'}
                  </button>
                  <button
                    type="button"
                    className={LINK}
                    disabled={picked.length === 0}
                    onClick={() => setPreviewing(true)}
                  >
                    문제 미리보기
                  </button>
                </div>
              )}
            </div>
            <p className="my-2 text-base text-ink-soft">
              {listed.length > 0
                ? '체크를 풀면 이번 방에서만 빠지고, 다시 체크하면 들어갑니다. 저장해 둔 그룹은 바뀌지 않습니다.'
                : '문제 그룹을 고르면 그 안의 문제가 여기에 나타납니다.'}
            </p>
            {library && (
              <PickedRows
                library={library}
                picks={picks}
                times={times}
                hidden={hidden}
                onChange={setPicks}
                onTime={setTime}
              />
            )}
          </section>

          <section className={`${CARD} lg:col-start-1 xl:col-start-3 xl:row-start-1 xl:row-end-4`}>
            <h2 className="mb-3 text-xl font-bold">3. 퀴즈 설정</h2>
            <SettingsFields settings={settings} onChange={choose} />
            <label htmlFor="title" className="mt-5 block text-lg font-semibold">
              방 이름
            </label>
            <input
              id="title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={40}
              autoComplete="off"
              placeholder={groupTitle ?? '예: 프론트엔드입문 3주차'}
              className={`${FIELD} mt-2 h-14`}
            />
            <p className="mt-2 text-base text-ink-soft">학생 화면에도 보이는 이름입니다.</p>
            <button type="submit" disabled={!name || busy} className={`${PRIMARY} mt-3 w-full`}>
              {busy ? '만드는 중' : picked.length ? `문제 ${picked.length}개로 방 만들기` : '방 만들기'}
            </button>
            {error && (
              <p role="alert" className="mt-3 text-lg font-semibold text-danger">
                {error}
              </p>
            )}
          </section>

          <section className={`${CARD} lg:col-start-1`}>
            <h2 className="text-xl font-bold">쓰던 방 다시 열기</h2>
            {library && rooms.length === 0 && (
              <p className="mt-3 text-lg text-ink-soft">방을 만들면 여기에 이름과 번호가 나타납니다.</p>
            )}
            <ul className="mt-3 grid grid-cols-1 gap-2">
              {(showAll ? rooms : rooms.slice(0, SHOWN_ROOMS)).map((room) => (
                <li key={room.code}>
                  <Link
                    to={`/host/${room.code}`}
                    className="flex min-h-14 items-center justify-between gap-3 rounded-xl border-2 border-line bg-surface px-4 py-2 hover:bg-accent-wash"
                  >
                    <span className="min-w-0 text-lg leading-snug font-bold">
                      {room.title || '이름 없는 방'}({room.code})
                    </span>
                    <span className="shrink-0 text-base text-ink-soft">{day.format(room.openedAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            {!showAll && rooms.length > SHOWN_ROOMS && (
              <button type="button" className={`${LINK} mt-2`} onClick={() => setShowAll(true)}>
                모두 보기 ({rooms.length}개)
              </button>
            )}
            <details className="mt-2">
              <summary className="min-h-12 cursor-pointer py-2 text-lg font-semibold text-accent-deep">
                번호로 열기
              </summary>
              <div className="flex gap-2">
                <input
                  aria-label="목록에 없는 방 번호"
                  form="open"
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="방 번호"
                  className={`${FIELD} h-14 min-w-0 flex-1`}
                />
                <button
                  type="submit"
                  form="open"
                  disabled={!isRoomCode(code)}
                  className={`${SECONDARY} shrink-0 px-5`}
                >
                  열기
                </button>
              </div>
              <p className="mt-2 text-base text-ink-soft">한 번 열면 다음부터 위 목록에 나타납니다.</p>
            </details>
          </section>
        </form>
        {/* 폼 안에 폼을 둘 수 없어 번호로 열기는 따로 둔 폼에 잇는다. */}
        <form id="open" onSubmit={open} />
      </main>
      {previewing && (
        <PreviewDialog
          questions={picked}
          once={settings.once}
          onSave={async ({ id }, draft) => {
            await backend.saveLibraryQuestion(draft, id);
            forgetTime(id);
          }}
          onClose={() => setPreviewing(false)}
        />
      )}
    </div>
  );
}
