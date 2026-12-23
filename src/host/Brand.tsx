import { Link } from 'react-router';

/** 누르면 선생님 홈으로 간다. */
export function Brand() {
  return (
    <Link to="/host" className="inline-flex min-h-12 shrink-0 items-center text-lg font-bold">
      클래스라이브
    </Link>
  );
}
