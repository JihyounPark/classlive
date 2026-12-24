import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { backend, findSameTitle, nextTitle, SameTitleError, type RoomSettings } from '../data';
import { useLibrary } from '../data/hooks';
import { CARD, FIELD, LINK, PRIMARY } from './buttons';
import { HostHeader } from './HostHeader';
import { LiveRooms } from './LiveRooms';
import { PreviewCard } from './PreviewCard';
import { GroupPicker, PickedRows } from './QuestionPicker';
import { readSettings, rememberSettings } from './room-settings';
import { SettingsFields } from './SettingsFields';
import { useAction } from './useAction';
import { useHideContent } from './useHideContent';
import { SAME_TITLE } from './room-sets';
import { usePicks } from './usePicks';

/** 문제 내기: 만들어 둔 문제를 골라 방을 만든다. 투표 중에 잠깐 나온 방이 있으면 맨 위에 보인다. */
export function RoomsPage() {
  const { library, failed } = useLibrary();
  const [title, setTitle] = useState<string | null>(null);
  const [roomName, setRoomName] = useState('');
  const { picks, setPicks, setTime, forgetTime, listed, picked } = usePicks(library);
  const [settings, setSettings] = useState(readSettings);
  const [hidden, setHidden] = useHideContent();
  const [previewed, setPreviewed] = useState<string | null>(null);
  const navigate = useNavigate();
  const { busy, error, run } = useAction();

  const preview = listed.find(({ id }) => id === previewed) ?? picked[0] ?? listed[0];
  // 이름을 고치지 않았거나 지웠으면 설문N을 쓴다.
  const defaultTitle = library ? nextTitle(library.rooms) : '';
  const name = title?.trim() || defaultTitle;

  // 만들고 넘어가는 사이에는 방금 만든 기본틀이 목록에 먼저 나타난다.
  const same = busy || !library ? undefined : findSameTitle(library.rooms, name);

  function choose(next: RoomSettings) {
    rememberSettings(next);
    setSettings(next);
  }

  function create(event: FormEvent) {
    event.preventDefault();
    // 만드는 사이 목록이 바뀌어도 이름이 다음 번호로 넘어가 보이지 않게 한다.
    setTitle(name);
    void run(
      async () => navigate(`/host/${await backend.createRoom(name, roomName.trim(), picked, settings)}`),
      (reason) =>
        reason instanceof SameTitleError
          ? SAME_TITLE
          : '방을 만들지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.',
    );
  }

  return (
    <div className="min-h-dvh">
      <HostHeader page="rooms" />
      <main className="mx-auto max-w-[110rem] px-5 py-4 md:px-7 md:py-5">
        <h1 className="sr-only">문제 내기</h1>
        {failed && (
          <p role="alert" className="mb-3 text-lg font-semibold text-danger">
            만들어 둔 문제와 방을 읽지 못했습니다. 화면을 새로고침해 주세요.
          </p>
        )}
        {library && <LiveRooms rooms={library.rooms} />}
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[clamp(18rem,26vw,24rem)_minmax(0,1fr)] xl:grid-cols-[clamp(18rem,23vw,24rem)_minmax(0,1fr)_clamp(18rem,22vw,24rem)]">
          <section className={CARD}>
            <h2 className="mb-3 text-xl font-bold">1. 문제 고르기</h2>
            {library && <GroupPicker library={library} picks={picks} hidden={hidden} onChange={setPicks} />}
            {!library && !failed && <p className="text-lg text-ink-soft">불러오는 중</p>}
          </section>

          <div className="grid min-w-0 grid-cols-1 gap-4">
            <section className={CARD}>
              <div className="flex flex-wrap items-center justify-between gap-x-4">
                <h2 className="text-xl font-bold">
                  2. 낼 문제 정리{' '}
                  {listed.length > 0 && (
                    <span className="text-accent-deep tabular-nums">
                      {picked.length} / {listed.length}개
                    </span>
                  )}
                </h2>
                <button type="button" className={LINK} onClick={() => setHidden(!hidden)}>
                  {hidden ? '내용 보이기' : '내용 가리기'}
                </button>
              </div>
              <p className="mt-1 mb-2 text-base text-ink-soft">
                {listed.length > 0
                  ? '체크한 문제만 냅니다. ✕를 누르면 이 목록에서만 빠집니다. 문제를 누르면 아래에 미리보기가 나옵니다.'
                  : '문제를 골라 “넣기”를 누르면 여기에 나타납니다.'}
              </p>
              <PickedRows
                rows={listed}
                picks={picks}
                hidden={hidden}
                current={preview?.id}
                onChange={setPicks}
                onTime={setTime}
                onPreview={setPreviewed}
              />
            </section>
            {preview && (
              <PreviewCard
                question={preview}
                picked={picked}
                hidden={hidden}
                onMove={setPreviewed}
                onSave={async ({ id }, draft) => {
                  await backend.saveLibraryQuestion(draft, id);
                  forgetTime(id);
                }}
              />
            )}
          </div>

          <form onSubmit={create} className={`${CARD} lg:col-start-2 xl:col-start-3`}>
            <h2 className="mb-3 text-xl font-bold">3. 퀴즈 설정</h2>
            <SettingsFields settings={settings} onChange={choose} />
            <label htmlFor="title" className="mt-5 block text-lg font-semibold">
              기본틀 이름
            </label>
            <input
              id="title"
              value={title ?? defaultTitle}
              // 기본 이름을 지우지 않고 바로 새 이름을 쓸 수 있게 한다.
              onFocus={(event) => title === null && event.target.select()}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={40}
              autoComplete="off"
              placeholder={defaultTitle}
              className={`${FIELD} mt-2 h-14`}
            />
            <p className="mt-2 text-base text-ink-soft">
              학생 화면에도 보이는 이름입니다. 만들면 첫 방이 바로 열리고, 다음부터는 이전 방에서 이 기본틀로 새 방을 엽니다.
            </p>
            {same && (
              <p role="alert" className="mt-2 text-lg font-semibold text-danger">
                {SAME_TITLE}{' '}
                <Link to={`/host/previous/${same.setId}`} className="inline-block py-1 text-accent-deep underline underline-offset-4">
                  있는 기본틀로 방 열기
                </Link>
              </p>
            )}
            <label htmlFor="room-name" className="mt-5 block text-lg font-semibold">
              방 이름 (분반)
            </label>
            <input
              id="room-name"
              value={roomName}
              onChange={(event) => setRoomName(event.target.value)}
              maxLength={40}
              autoComplete="off"
              placeholder="예: 가반"
              className={`${FIELD} mt-2 h-14`}
            />
            <p className="mt-2 text-base text-ink-soft">
              지금 여는 첫 방의 이름입니다. 비워 두면 연 날짜와 시각이 이름이 됩니다. 학생에게는 보이지 않습니다.
            </p>
            <button type="submit" disabled={!name || busy || same !== undefined} className={`${PRIMARY} mt-3 w-full px-3!`}>
              {busy ? '만드는 중' : picked.length ? `문제 ${picked.length}개로 방 만들기` : '방 만들기'}
            </button>
            {error && (
              <p role="alert" className="mt-3 text-lg font-semibold text-danger">
                {error}
              </p>
            )}
          </form>
        </div>
      </main>
    </div>
  );
}
