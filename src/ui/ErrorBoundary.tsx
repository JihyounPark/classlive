import { Component, type ReactNode } from 'react';
import { Message } from './Message';
import { t } from '../i18n';

/** 예상하지 못한 오류로 빈 화면이 남지 않게 한다. 진행 상황은 서버에 있어 새로고침하면 이어진다. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Message title={t('화면을 불러오지 못했습니다')}>
        <p className="text-lg text-ink-soft">{t('인터넷 연결을 확인하고 아래 버튼을 눌러 주세요. 하던 곳에서 이어집니다.')}</p>
        <button
          type="button"
          className="mt-2 h-14 rounded-2xl bg-accent px-8 text-lg font-bold text-white"
          onClick={() => location.reload()}
        >{t('다시 열기')}</button>
      </Message>
    );
  }
}
