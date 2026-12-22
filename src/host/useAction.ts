import { useRef, useState } from 'react';

/** 버튼을 눌렀을 때의 저장 작업. 하는 동안 다시 눌리지 않게 하고, 실패하면 할 일을 알린다. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const running = useRef(false);

  async function run(
    action: () => Promise<void>,
    describe: (reason: unknown) => string | null = () =>
      '저장하지 못했습니다. 인터넷 연결을 확인하고 다시 눌러 주세요.',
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

  return { busy, error, run };
}
