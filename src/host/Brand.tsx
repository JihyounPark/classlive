import { Link } from 'react-router';
import { AppName } from '../ui/AppName';

/** 누르면 선생님 홈으로 간다. */
export function Brand({ compact }: { compact?: boolean }) {
  return (
    <Link to="/host" className="relative inline-flex min-h-12 shrink-0 items-center">
      <AppName compact={compact} />
    </Link>
  );
}
