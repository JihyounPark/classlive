import cloud from 'd3-cloud';
import { motion } from 'motion/react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { Word } from './words';
import { t } from '../i18n';

const FAMILY = 'Pretendard Variable';
const COLORS = ['fill-ink', 'fill-accent-deep', 'fill-accent'];
/** 교실 뒤에서도 읽히는 가장 작은 글자 */
const MIN_SIZE = 24;

interface Placed extends cloud.Word {
  word: Word;
}

/** 자리에 다 들어가지 않으면 큰 글자부터 줄여 다시 놓는다. */
function place(words: Word[], width: number, height: number, done: (placed: Placed[]) => void) {
  const most = Math.max(...words.map((word) => word.count));
  let largest = Math.max(MIN_SIZE, Math.min(height / 3, width / 8));
  const attempt = () => {
    cloud<Placed>()
      .size([Math.floor(width), Math.floor(height)])
      .words(words.map((word) => ({ word, text: word.label })))
      .font(FAMILY)
      .fontWeight(700)
      .fontSize((item) => MIN_SIZE + (largest - MIN_SIZE) * Math.sqrt(item.word.count / most))
      .rotate(0)
      .padding(6)
      // 같은 답이면 늘 같은 자리에 놓여 화면이 덜 흔들린다.
      .random(() => 0.5)
      .on('end', (placed) => {
        if (placed.length === words.length || largest <= MIN_SIZE + 1) return done(placed);
        largest = Math.max(MIN_SIZE, largest * 0.8);
        attempt();
      })
      .start();
  };
  attempt();
}

export function WordCloud({
  words,
  onHide,
}: {
  words: Word[];
  /** 없으면 보기만 한다. */
  onHide?: (word: Word) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [placed, setPlaced] = useState<Placed[] | null>(null);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry!.contentRect;
      setSize({ width, height });
    });
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!size.width || !size.height) return;
    if (words.length === 0) return setPlaced([]);
    let stale = false;
    const arrange = () => {
      if (!stale) place(words, size.width, size.height, setPlaced);
    };
    // 글꼴을 받기 전에 크기를 재면 글자가 겹친다.
    const text = words.map((word) => word.label).join('');
    document.fonts.load(`700 40px "${FAMILY}"`, text).then(arrange, arrange);
    return () => {
      stale = true;
    };
  }, [words, size]);

  // 숨긴 답은 다시 놓기를 기다리지 않고 바로 지운다.
  const current = new Set(words.map((word) => word.key));
  const shown = placed?.filter((item) => current.has(item.word.key)) ?? [];
  const missing = placed ? words.length - shown.length : 0;

  const press = (word: Word) => (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    onHide?.(word);
  };

  return (
    <div className="flex flex-1 flex-col">
      <div ref={box} className="relative min-h-72 flex-1">
        <svg
          className="absolute inset-0 size-full overflow-visible"
          viewBox={`${-size.width / 2} ${-size.height / 2} ${size.width || 1} ${size.height || 1}`}
          aria-label={t('워드클라우드')}
          role="group"
        >
          {shown.map((item, index) => (
            <motion.g
              key={item.word.key}
              initial={{ opacity: 0, x: item.x, y: item.y }}
              animate={{ opacity: 1, x: item.x, y: item.y }}
            >
              <text
                {...(onHide && {
                  role: 'button',
                  tabIndex: 0,
                  'aria-label': t('{1} {2}명, 누르면 숨기기', item.word.label, item.word.count),
                  onClick: () => onHide(item.word),
                  onKeyDown: press(item.word),
                })}
                textAnchor="middle"
                className={`font-bold ${onHide ? 'cursor-pointer hover:opacity-60' : ''} ${COLORS[index % COLORS.length]}`}
                style={{ fontSize: item.size }}
              >
                {item.word.label}
              </text>
            </motion.g>
          ))}
        </svg>
      </div>
      {missing > 0 && (
        <p className="text-center text-xl text-ink-soft">{t('{1}개는 자리가 없습니다. 목록에서 볼 수 있습니다.', missing)}</p>
      )}
    </div>
  );
}
