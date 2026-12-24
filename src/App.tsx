import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router';
import { loadPage } from './load-page';
import { JoinPage } from './student/JoinPage';
import { StudentRoomPage } from './student/StudentRoomPage';
import { Message } from './ui/Message';
import { t, useLang } from './i18n';

// 학생 휴대폰이 교사 화면 코드를 내려받지 않도록 따로 불러온다.
const HostPage = lazy(() => loadPage(() => import('./host/HostPage')));

export function App() {
  useLang();
  return (
    <HashRouter>
      <Suspense fallback={<Message title={t('불러오는 중')} />}>
        <Routes>
          <Route path="/" element={<JoinPage />} />
          <Route path="/r/:code" element={<StudentRoomPage />} />
          <Route path="/host" element={<HostPage view="home" />} />
          <Route path="/host/questions" element={<HostPage view="questions" />} />
          <Route path="/host/rooms" element={<HostPage view="rooms" />} />
          <Route path="/host/previous" element={<HostPage view="previous" />} />
          <Route path="/host/previous/:code" element={<HostPage view="previous" />} />
          <Route path="/host/previous/:code/results" element={<HostPage view="results" />} />
          <Route path="/host/:code" element={<HostPage view="room" />} />
          <Route path="/host/:code/edit" element={<HostPage view="edit" />} />
          <Route path="/host/:code/screen" element={<HostPage view="screen" />} />
          <Route path="/host/:code/practice" element={<HostPage view="practice" />} />
          {/* 예전에 결과를 모아 보던 주소 */}
          <Route path="/host/:code/results" element={<Navigate to=".." relative="path" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </HashRouter>
  );
}
