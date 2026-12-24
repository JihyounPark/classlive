import { useRef, useState } from 'react';
import { useLasting } from '../ui/useLasting';
import { t } from '../i18n';

/** 버튼을 눌렀을 때의 저장 작업. 하는 동안 다시 눌리지 않게 하고, 실패하면 할 일을 알린다. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const running = useRef(false);
  const slow = useLasting(busy, 6000);

  async function run(
    action: () => Promise<void>,
    describe: (reason: unknown) => string | null = () =>
      t('저장하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.'),
  ) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (reason) {
      setError(describe(reason));
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  // 연결이 끊긴 동안의 저장은 실패하지 않고 연결되기를 기다린다.
  const waiting = slow ? t('아직 저장하는 중입니다. 화면을 닫지 말고 인터넷 연결을 확인해 주세요.') : null;
  return { busy, error: error ?? waiting, run };
}
