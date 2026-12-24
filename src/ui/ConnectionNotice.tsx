import { useLasting } from './useLasting';
import { useOnline } from './useOnline';
import { t } from '../i18n';

/** 연결이 끊긴 동안 화면 위에 알린다. 보이던 내용은 그대로 두고, 이어지면 저절로 사라진다. */
export function ConnectionNotice({ stale = false }: { stale?: boolean }) {
  const online = useOnline();
  const lost = useLasting(!online || stale, 1500);
  return (
    <div role="status" className="sticky top-0 z-10 bg-ink text-center text-white">
      {lost && (
        <p className="px-5 py-3 text-lg font-semibold">{t('연결이 끊겼습니다. 다시 연결하는 중입니다.')}</p>
      )}
    </div>
  );
}
