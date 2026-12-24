import { MotionConfig } from 'motion/react';
import { useParams } from 'react-router';
import { useTeacher } from '../data/hooks';
import { ConnectionNotice } from '../ui/ConnectionNotice';
import { Message } from '../ui/Message';
import { HostHome } from './HostHome';
import { HostRoom } from './HostRoom';
import { LibraryPage } from './LibraryPage';
import { PreviousPage } from './PreviousPage';
import { ResultsPage } from './ResultsPage';
import { RoomsPage } from './RoomsPage';
import { SignIn } from './SignIn';

type View = 'home' | 'questions' | 'rooms' | 'previous' | 'results' | 'room' | 'edit' | 'practice' | 'screen';

export default function HostPage({ view }: { view: View }) {
  const { code = '' } = useParams();
  const teacher = useTeacher();

  if (teacher.status === 'loading') return <Message title="불러오는 중" />;
  if (teacher.status === 'signedOut') return <SignIn />;
  if (view === 'home' || view === 'questions' || view === 'rooms' || view === 'previous' || view === 'results') {
    return (
      <>
        <ConnectionNotice />
        {view === 'home' && <HostHome />}
        {view === 'questions' && <LibraryPage />}
        {view === 'rooms' && <RoomsPage />}
        {view === 'previous' && <PreviousPage code={code || null} />}
        {view === 'results' && <ResultsPage key={code} code={code} />}
      </>
    );
  }
  return (
    <MotionConfig reducedMotion="user">
      <HostRoom key={code} code={code} view={view} />
    </MotionConfig>
  );
}
