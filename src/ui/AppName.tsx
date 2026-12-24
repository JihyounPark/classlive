import { t } from '../i18n';

/** 앱 아이콘과 이름. compact는 좁은 화면에서 이름을 숨기고 아이콘만 남긴다. */
export function AppName({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2 text-lg font-bold">
      <img src="./app-icon.svg" alt="" width={28} height={28} className="size-[1.55em] shrink-0" />
      <span className={compact ? 'max-[559px]:sr-only' : undefined}>{t('클래스라이브')}</span>
    </span>
  );
}
