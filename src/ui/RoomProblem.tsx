import { Message } from './Message';
import { t } from '../i18n';

/** 방을 읽지 못했을 때 할 일을 알린다. */
export function RoomProblem({ status }: { status: 'offline' | 'error' }) {
  if (status === 'offline') {
    return (
      <Message title={t('인터넷에 연결하는 중')}>
        <p className="text-lg text-ink-soft">{t('와이파이나 데이터를 확인해 주세요. 연결되면 저절로 들어갑니다.')}</p>
      </Message>
    );
  }
  return (
    <Message title={t('방에 연결하지 못했습니다')}>
      <p className="text-lg text-ink-soft">{t('잠시 뒤 아래 버튼을 눌러 주세요.')}</p>
      <button
        type="button"
        className="mt-2 h-14 rounded-2xl bg-accent px-8 text-lg font-bold text-white"
        onClick={() => location.reload()}
      >{t('다시 연결')}</button>
    </Message>
  );
}
