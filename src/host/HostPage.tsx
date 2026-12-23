import { MotionConfig } from 'motion/react';
import { useParams } from 'react-router';
import { useTeacher } from '../data/hooks';
import { ConnectionNotice } from '../ui/ConnectionNotice';
import { Message } from '../ui/Message';
import { HostHome } from './HostHome';
import { HostRoom } from './HostRoom';
import { LibraryPage } from './LibraryPage';
import { RoomsPage } from './RoomsPage';
import { SignIn } from './SignIn';

type View = 'home' | 'questions' | 'rooms' | 'room' | 'results' | 'edit' | 'practice' | 'screen';

export default function HostPage({ view }: { view: View }) {
  const { code = '' } = useParams();
  const teacher = useTeacher();

  if (teacher.status === 'loading') return <Message title="불러오는 중" />;
  if (teacher.status === 'signedOut') return <SignIn />;
  if (view === 'home' || view === 'questions' || view === 'rooms') {
    return (
      <>
        <ConnectionNotice />
        {view === 'home' && <HostHome />}
        {view === 'questions' && <LibraryPage />}
        {view === 'rooms' && <RoomsPage />}
      </>
    );
  }
  return (
    <MotionConfig reducedMotion="user">
      <HostRoom key={code} code={code} view={view} />
    </MotionConfig>
  );
}
