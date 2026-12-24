import { useEffect, useState } from 'react';

type Signal = 'here' | 'bye' | 'who';

const channel = (code: string) => new BroadcastChannel(`classlive:screen:${code}`);
/** 창이 말없이 사라졌을 때를 위해 되물어 보는 간격 */
const ASK_MS = 4000;

/** 강의실 창이 떠 있다고 같은 브라우저의 교수 화면에 알린다. */
export function useWindowSignal(code: string) {
  useEffect(() => {
    const line = channel(code);
    const say = (signal: Signal) => line.postMessage(signal);
    line.onmessage = ({ data }: MessageEvent<Signal>) => {
      if (data === 'who') say('here');
    };
    const bye = () => say('bye');
    addEventListener('pagehide', bye);
    say('here');
    return () => {
      removeEventListener('pagehide', bye);
      bye();
      line.close();
    };
  }, [code]);
}

/** 이 브라우저에서 연 강의실 창이 떠 있는지 */
export function useClassroomOpen(code: string): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const line = channel(code);
    let heard = false;
    line.onmessage = ({ data }: MessageEvent<Signal>) => {
      if (data === 'who') return;
      heard = data === 'here';
      setOpen(heard);
    };
    const ask = () => line.postMessage('who' satisfies Signal);
    ask();
    // 답이 오지 않았으면 닫힌 것이다. 물어본 답은 다음에 물을 때까지 온다.
    const timer = setInterval(() => {
      setOpen(heard);
      heard = false;
      ask();
    }, ASK_MS);
    return () => {
      clearInterval(timer);
      line.close();
    };
  }, [code]);
  return open;
}

/** 프로젝터에 띄울 창을 연다. 이미 열려 있으면 그 창을 앞으로 가져온다. 브라우저가 막으면 false */
export function openClassroom(code: string): boolean {
  const url = `${location.pathname}${location.search}#/host/${code}/screen`;
  const opened = window.open(url, `classlive-screen-${code}`, 'popup,width=1280,height=720');
  opened?.focus();
  return opened !== null;
}

/** 휴대폰과 태블릿은 창을 나란히 둘 수 없어, 새 탭을 열면 교수 화면이 가려진다. */
export const isTouchDevice = () => matchMedia('(hover: none) and (pointer: coarse)').matches;
