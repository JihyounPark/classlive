import { Link } from 'react-router';
import { backend, type Room } from '../data';
import { useLibrary } from '../data/hooks';
import { Message } from '../ui/Message';
import { LINK, PRIMARY, SECONDARY } from './buttons';
import { useAction } from './useAction';
import { t } from '../i18n';

/** 나가거나 끝낸 방의 주소로 바로 들어왔을 때 */
export function ClosedRoom({ room }: { room: Room }) {
  const { busy, error, run } = useAction();
  const { library, failed } = useLibrary();
  const saved = library?.rooms.find(({ code }) => code === room.code);
  const left = room.entry === 'left';
  // 모든 문제를 마친 방은 이어서 열지 않는다. 목록을 읽지 못했거나 목록에 없으면 막지 않는다.
  const resumable = left && (failed || (library !== null && saved?.finished !== true));
  return (
    <Message title={left ? t('나간 방입니다') : t('끝난 방입니다')}>
      <p className="text-lg text-ink-soft">
        {left && saved?.finished
          ? t('모든 문제를 마친 방이라 이어서 열지 않습니다. 결과를 보거나, 이전 방에서 같은 문제로 새로 열 수 있습니다.')
          : left
          ? t('들어왔던 학생과 받은 답이 그대로 있습니다. 이어서 열면 같은 번호로 계속합니다.')
          : t('이 방은 다시 열 수 없습니다. 결과를 보거나, 이전 방에서 같은 문제로 새로 열 수 있습니다.')}
      </p>
      {resumable && (
        <button
          type="button"
          className={PRIMARY}
          disabled={busy}
          onClick={() => void run(() => backend.resumeRoom(room.code))}
        >{t('이어서 다시 열기')}</button>
      )}
      <Link to={`/host/previous/${room.code}/results?room=${room.code}`} className={`${SECONDARY} flex items-center`}>{t('결과 보기')}</Link>
      <Link to={`/host/previous/${room.code}`} className={`${LINK} flex items-center`}>{t('이전 방으로')}</Link>
      <p role="alert" className="text-lg font-semibold text-danger empty:hidden">
        {error}
      </p>
    </Message>
  );
}
