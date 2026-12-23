import { useState } from 'react';
import type { Room } from '../data';
import { SECONDARY } from './buttons';
import { ClassroomButton } from './ClassroomButton';
import { Dialog } from './Dialog';
import { useScreenStats } from './useScreenStats';
import { ViewSwitch } from './ViewSwitch';

const MODES = [
  { value: 'count', label: '문제와 인원만' },
  { value: 'stats', label: '실시간 통계도' },
] as const;
const LINK = 'min-h-12 text-lg font-semibold text-accent-deep underline underline-offset-4';

/** 답을 받는 동안 강의실 화면에 통계까지 보일지 고른다. */
export function StatsChoice() {
  const [stats, setStats] = useScreenStats();
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <span className="text-lg font-semibold">강의실 화면에는</span>
      <ViewSwitch
        label="강의실 화면에 보일 것"
        options={MODES}
        value={stats ? 'stats' : 'count'}
        onChange={(mode) => setStats(mode === 'stats')}
      />
    </div>
  );
}

/** 연습을 시작하기 전에 강의실 화면을 준비한다. */
export function ScreenSetup({ room }: { room: Room }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <StatsChoice />
      <div className="flex flex-wrap justify-center gap-x-6">
        <ClassroomButton room={room} live={null} practice className={LINK}>
          강의실 화면 열기
        </ClassroomButton>
        <ScreenHelp className={LINK} />
      </div>
    </div>
  );
}

export function ScreenHelp({ className }: { className: string }) {
  const [help, setHelp] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setHelp(true)}>
        화면 나누는 방법
      </button>
      {help && (
        <Dialog label="화면 나누는 방법" onClose={() => setHelp(false)} className="max-w-2xl">
          <div className="text-left text-lg">
            <h2 className="text-2xl font-bold">화면 나누는 방법</h2>
            <p className="mt-3">
              지금 이 화면은 교수 화면이라 통계가 늘 보입니다. 학생에게는 강의실 화면만 보여 주세요.
            </p>
            <h3 className="mt-5 text-xl font-bold">노트북과 프로젝터를 따로 쓸 때</h3>
            <ol className="mt-2 list-decimal space-y-1 pl-6">
              <li>
                프로젝터를 연결하고 화면을 “확장”으로 바꿉니다. 윈도우는 윈도우 키와 P를 함께 누르고, 맥은
                시스템 설정의 디스플레이에서 바꿉니다.
              </li>
              <li>“강의실 화면에 QR 띄우기”를 누르고, 새 창을 프로젝터 쪽으로 끌어다 놓습니다.</li>
              <li>새 창에서 “전체 화면”을 누릅니다.</li>
            </ol>
            <h3 className="mt-5 text-xl font-bold">프로젝터에 노트북과 똑같은 화면만 나올 때</h3>
            <ol className="mt-2 list-decimal space-y-1 pl-6">
              <li>컴퓨터에서 이 방을 열고 “강의실 화면에 QR 띄우기”로 뜬 창만 보여 줍니다.</li>
              <li>휴대폰에서 같은 구글 계정으로 로그인해 이 방을 열고, 휴대폰으로 진행합니다.</li>
            </ol>
            <div className="mt-6 flex justify-end">
              <button type="button" className={SECONDARY} onClick={() => setHelp(false)}>
                닫기
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
