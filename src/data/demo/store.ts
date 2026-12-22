/** 같은 브라우저의 탭끼리 공유되는 작은 저장소. 저장이 막힌 브라우저에서는 메모리만 쓴다. */
const PREFIX = 'classlive-demo:';
const memory = new Map<string, string>();
const listeners = new Set<() => void>();

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function notify() {
  for (const listener of [...listeners]) listener();
}

export function read(key: string): string | null {
  return memory.get(key) ?? storage()?.getItem(PREFIX + key) ?? null;
}

export function write(key: string, value: string) {
  try {
    const store = storage();
    if (!store) throw new Error('no storage');
    store.setItem(PREFIX + key, value);
  } catch {
    memory.set(key, value);
  }
  notify();
}

export function keys(startsWith: string): string[] {
  const found = new Set([...memory.keys()]);
  const store = storage();
  for (let i = 0; store && i < store.length; i++) {
    const key = store.key(i);
    if (key?.startsWith(PREFIX)) found.add(key.slice(PREFIX.length));
  }
  return [...found].filter((key) => key.startsWith(startsWith)).sort();
}

export function removeAll(startsWith: string) {
  for (const key of keys(startsWith)) {
    memory.delete(key);
    storage()?.removeItem(PREFIX + key);
  }
  notify();
}

/** 이 탭과 다른 탭의 변경을 모두 알려 준다. */
export function subscribe(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key.startsWith(PREFIX)) listener();
  };
  listeners.add(listener);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}
