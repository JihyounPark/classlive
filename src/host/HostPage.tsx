import { MotionConfig } from 'motion/react';
import { useParams } from 'react-router';
import { useTeacher } from '../data/hooks';
import { Message } from '../ui/Message';
import { HostHome } from './HostHome';
import { HostRoom } from './HostRoom';
import { SignIn } from './SignIn';

export default function HostPage({ edit = false }: { edit?: boolean }) {
  const { code } = useParams();
  const teacher = useTeacher();

  if (teacher.status === 'loading') return <Message title="불러오는 중" />;
  if (teacher.status === 'signedOut') return <SignIn />;
  return (
    <MotionConfig reducedMotion="user">
      {code ? <HostRoom key={code} code={code} edit={edit} /> : <HostHome />}
    </MotionConfig>
  );
}
