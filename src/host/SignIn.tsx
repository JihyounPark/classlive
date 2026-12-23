import { Link, useParams } from 'react-router';
import { backend, SignInError } from '../data';
import { AppName } from '../ui/AppName';
import { PRIMARY, SECONDARY } from './buttons';
import { useAction } from './useAction';

function describe(reason: unknown): string | null {
  switch (reason instanceof SignInError ? reason.reason : 'unknown') {
    case 'cancelled':
      return null;
    case 'popupBlocked':
      return '로그인 창이 막혔습니다. 주소창에서 팝업을 허용한 뒤 다시 눌러 주세요.';
    case 'network':
      return '인터넷에 연결되지 않았습니다. 연결을 확인하고 다시 눌러 주세요.';
    default:
      return '로그인하지 못했습니다. 크롬에서 이 주소를 열어 다시 눌러 주세요.';
  }
}

export function SignIn() {
  const { busy, error, run } = useAction();
  const { code } = useParams();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col px-5 py-6">
      <AppName />
      <div className="my-auto flex flex-col items-center gap-4 py-6 text-center">
      <h1 className="text-3xl font-bold">선생님 화면</h1>
      <p className="text-lg text-ink-soft">
        구글 계정으로 로그인하면 문제와 방을 만들 수 있습니다. 학생은 로그인하지 않습니다.
      </p>
      <button
        type="button"
        className={`${PRIMARY} mt-2`}
        disabled={busy}
        onClick={() => void run(() => backend.signInTeacher(), describe)}
      >
        {busy ? '로그인하는 중' : '구글로 로그인'}
      </button>
      {error && (
        <p role="alert" className="text-lg font-semibold text-danger">
          {error}
        </p>
      )}
      </div>
      <div className="border-t border-line pt-5 text-center">
        <p className="text-lg font-semibold">학생인가요?</p>
        <Link
          to={code ? `/r/${code}` : '/'}
          className={`${SECONDARY} mt-3 flex items-center justify-center`}
        >
          학생 화면으로 가기
        </Link>
      </div>
    </main>
  );
}
