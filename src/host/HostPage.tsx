import { MotionConfig } from 'motion/react';
import { useParams } from 'react-router';
import { useTeacher } from '../data/hooks';
import { Message } from '../ui/Message';
import { HostHome } from './HostHome';
import { HostRoom } from './HostRoom';
import { LibraryPage } from './LibraryPage';
import { RoomsPage } from './RoomsPage';
import { SignIn } from './SignIn';

type View = 'home' | 'questions' | 'rooms' | 'room' | 'edit' | 'practice' | 'screen';

export default function HostPage({ view }: { view: View }) {
  const { code = '' } = useParams();
  const teacher = useTeacher();

  if (teacher.status === 'loading') return <Message title="불러오는 중" />;
  if (teacher.status === 'signedOut') return <SignIn />;
  if (view === 'home') return <HostHome />;
  if (view === 'questions') return <LibraryPage />;
  if (view === 'rooms') return <RoomsPage />;
  return (
    <MotionConfig reducedMotion="user">
      <HostRoom key={code} code={code} view={view} />
    </MotionConfig>
  );
}
