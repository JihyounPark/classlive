import { useEffect, useState } from 'react';
import type { LiveQuestion, RoomBackend, RoomSettings } from '../data';
import { DEFAULT_SETTINGS } from '../data/types';
import { cell, type Simulation, type Snapshot } from './simulation';

type Message = { type: 'hello' } | { type: 'state'; snapshot: Snapshot } | { type: 'bye' };

const channel = (code: string) => new BroadcastChannel(`classlive:practice:${code}`);

/** 연습하는 모습을 같은 브라우저에 열린 강의실 화면으로 보낸다. */
export function castPractice(code: string, simulation: Simulation): () => void {
  const line = channel(code);
  let latest: Snapshot | null = null;
  const send = (message: Message) => line.postMessage(message);
  const stop = simulation.watchSnapshot((snapshot) => {
    latest = snapshot;
    send({ type: 'state', snapshot });
  });
  line.onmessage = ({ data }: MessageEvent<Message>) => {
    if (data.type === 'hello' && latest) send({ type: 'state', snapshot: latest });
  };
  const bye = () => send({ type: 'bye' });
  // 연습하던 창을 그냥 닫아도 강의실 화면이 실제 방으로 돌아가게 한다.
  addEventListener('pagehide', bye);
  return () => {
    removeEventListener('pagehide', bye);
    stop();
    bye();
    line.close();
  };
}

export interface Mirror {
  backend: RoomBackend;
  live: LiveQuestion | null;
  settings: RoomSettings;
}

/** 다른 창의 연습을 비춘다. 연습하고 있지 않으면 null */
export function usePracticeMirror(code: string): Mirror | null {
  const [mirror, setMirror] = useState<Mirror | null>(null);
  useEffect(() => {
    const line = channel(code);
    const state = cell<Snapshot>({ live: null, settings: DEFAULT_SETTINGS, present: 0, answers: {}, hidden: {} });
    const ignore = async () => {};
    const backend: RoomBackend = {
      watchOwnRoom: () => () => {},
      watchQuestions: () => () => {},
      watchJoined: (_code, onChange) => state.watch(({ present }) => onChange(present)),
      watchAnswers: (_code, questionId, onChange) =>
        state.watch(({ answers, present }) => onChange({ values: answers[questionId] ?? [], present })),
      watchHiddenWords: (_code, questionId, onChange) =>
        state.watch(({ hidden }) => onChange(hidden[questionId] ?? [])),
      hideWord: ignore,
      showAllWords: ignore,
      saveSettings: ignore,
      setSeconds: ignore,
      startQuestion: ignore,
      reviewQuestion: ignore,
      updateLive: ignore,
      endQuestion: ignore,
    };
    line.onmessage = ({ data }: MessageEvent<Message>) => {
      if (data.type === 'bye') setMirror(null);
      if (data.type !== 'state') return;
      state.set(data.snapshot);
      setMirror({ backend, live: data.snapshot.live, settings: data.snapshot.settings });
    };
    line.postMessage({ type: 'hello' } satisfies Message);
    return () => line.close();
  }, [code]);
  return mirror;
}
