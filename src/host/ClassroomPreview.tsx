import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { t } from '../i18n';

const WIDTH = 1280;
const HEIGHT = 720;
const EMPTY = '<!doctype html><html lang="ko" data-stage><head></head><body></body></html>';

/**
 * 강의실 화면을 작게 비춘다. 글자 크기가 창 크기를 따르므로, 강의실 창과 같은 크기의 틀 안에 그린 뒤 통째로 줄인다.
 * 내용은 이 화면이 이미 읽은 것을 그대로 쓰고 DB를 더 읽지 않는다.
 */
export function ClassroomPreview({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [scale, setScale] = useState(0);
  const [body, setBody] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setScale(entry!.contentRect.width / WIDTH));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  function fill() {
    const inside = frame.current?.contentDocument;
    if (!inside) return;
    for (const style of document.head.querySelectorAll('style, link[rel="stylesheet"]')) {
      inside.head.append(style.cloneNode(true));
    }
    setBody(inside.body);
  }

  return (
    <div
      ref={box}
      className="relative aspect-video w-full overflow-hidden rounded-xl bg-page ring-4 ring-ink"
    >
      <iframe
        ref={frame}
        title={t('강의실 화면 미리 보기')}
        srcDoc={EMPTY}
        onLoad={fill}
        tabIndex={-1}
        inert
        width={WIDTH}
        height={HEIGHT}
        className="pointer-events-none absolute top-0 left-0 max-w-none origin-top-left border-0"
        style={{ transform: `scale(${scale})` }}
      />
      {body && createPortal(children, body)}
    </div>
  );
}
