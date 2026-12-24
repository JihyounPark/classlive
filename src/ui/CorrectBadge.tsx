import { t } from '../i18n';

/** 공개한 정답 표시. 색만이 아니라 글자로도 알린다. */
export function CorrectBadge() {
  return (
    <span className="ml-3 inline-block rounded-lg bg-open px-[0.5em] py-[0.1em] align-middle text-[0.75em] font-bold whitespace-nowrap text-white">{t('✓ 정답')}</span>
  );
}
