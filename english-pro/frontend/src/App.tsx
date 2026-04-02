import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Suspense, lazy, useEffect } from 'react';
import { useAuthStore } from './stores/authStore';
import './App.css';

// 懒加载页面组件
const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Learning = lazy(() => import('./pages/Learning'));
const Review = lazy(() => import('./pages/Review'));
const Quiz = lazy(() => import('./pages/Quiz'));
const QuizReport = lazy(() => import('./pages/QuizReport'));
const Dictation = lazy(() => import('./pages/Dictation'));
const Profile = lazy(() => import('./pages/Profile'));
const ReminderSettings = lazy(() => import('./pages/ReminderSettings'));
const ListeningQuiz = lazy(() => import('./pages/ListeningQuiz'));
const Achievements = lazy(() => import('./pages/Achievements'));
const LearningCalendar = lazy(() => import('./pages/LearningCalendar'));
const WrongWords = lazy(() => import('./pages/WrongWords'));
const Leaderboard = lazy(() => import('./pages/Leaderboard'));
const VocabularyList = lazy(() => import('./pages/VocabularyList'));
const VocabularyDetail = lazy(() => import('./pages/VocabularyDetail'));

// V1.1 社交版页面
const Social = lazy(() => import('./pages/Social'));
const Friends = lazy(() => import('./pages/Friends'));
const Challenges = lazy(() => import('./pages/Challenges'));
const ChallengeResult = lazy(() => import('./pages/ChallengeResult'));
const Groups = lazy(() => import('./pages/Groups'));
const GroupDetail = lazy(() => import('./pages/GroupDetail'));

// 懒加载骨架屏组件
function PageSkeleton() {
  return (
    <div className="page-skeleton">
      <div className="skeleton-header">
        <div className="skeleton-avatar"></div>
        <div className="skeleton-title"></div>
      </div>
      <div className="skeleton-content">
        <div className="skeleton-line"></div>
        <div className="skeleton-line short"></div>
        <div className="skeleton-line"></div>
        <div className="skeleton-line medium"></div>
      </div>
    </div>
  );
}

// 懒加载路由包装组件
function LazyRoute({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      {children}
    </Suspense>
  );
}

// 受保护的路由组件
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, fetchUser } = useAuthStore();
  const isGuestMode = localStorage.getItem('guestMode') === 'true';

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  if (isLoading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner">📚</div>
        <p>加载中...</p>
      </div>
    );
  }

  if (!isAuthenticated && !isGuestMode) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

// 公开路由（已登录用户或游客模式重定向到首页）
function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore();
  const isGuestMode = localStorage.getItem('guestMode') === 'true';
  
  if (isAuthenticated || isGuestMode) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

function App() {
  return (
    <Router>
      <Routes>
        {/* 公开路由 */}
        <Route 
          path="/login" 
          element={
            <LazyRoute>
              <PublicRoute>
                <Login />
              </PublicRoute>
            </LazyRoute>
          } 
        />
        
        {/* 受保护的路由 */}
        <Route 
          path="/dashboard" 
          element={
            <LazyRoute>
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            </LazyRoute>
          } 
        />
        <Route 
          path="/learning" 
          element={
            <LazyRoute>
              <ProtectedRoute>
                <Learning />
              </ProtectedRoute>
            </LazyRoute>
          } 
        />
        <Route 
          path="/review" 
          element={
            <LazyRoute>
              <ProtectedRoute>
                <Review />
              </ProtectedRoute>
            </LazyRoute>
          } 
        />
        <Route
          path="/profile"
          element={
            <LazyRoute>
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            </LazyRoute>
          }
        />
        <Route
          path="/settings/reminder"
          element={
            <LazyRoute>
              <ProtectedRoute>
                <ReminderSettings />
              </ProtectedRoute>
            </LazyRoute>
          }
        />
        <Route
          path="/achievements"
          element={
            <LazyRoute>
              <ProtectedRoute>
                <Achievements />
              </ProtectedRoute>
            </LazyRoute>
          }
        />
        <Route
          path="/calendar"
          element={
            <LazyRoute>
              <ProtectedRoute>
                <LearningCalendar />
              </ProtectedRoute>
            </LazyRoute>
          }
        />
        <Route
          path="/wrong-words"
          element={
            <LazyRoute>
              <ProtectedRoute>
                <WrongWords />
              </ProtectedRoute>
            </LazyRoute>
          }
        />
        <Route
          path="/leaderboard"
          element={
            <LazyRoute>
              <ProtectedRoute>
                <Leaderboard />
              </ProtectedRoute>
            </LazyRoute>
          }
        />
        <Route
          path="/quiz" 
          element={
            <LazyRoute>
              <ProtectedRoute>
                <Quiz />
              </ProtectedRoute>
            </LazyRoute>
          } 
        />
        <Route
          path="/quiz/listening"
          element={
            <LazyRoute>
              <ProtectedRoute>
                <ListeningQuiz />
              </ProtectedRoute>
            </LazyRoute>
          }
        />
        <Route
          path="/quiz/report" 
          element={
            <LazyRoute>
              <ProtectedRoute>
                <QuizReport />
              </ProtectedRoute>
            </LazyRoute>
          } 
        />
<Route
          path="/dictation" 
          element={
            <LazyRoute>
              <ProtectedRoute>
                <Dictation />
              </ProtectedRoute>
            </LazyRoute>
          } 
        />
        <Route
          path="/vocabulary"
          element={
            <LazyRoute>
              <ProtectedRoute>
                <VocabularyList />
              </ProtectedRoute>
            </LazyRoute>
          }
        />
        <Route
          path="/vocabulary/:id"
          element={
            <LazyRoute>
              <ProtectedRoute>
                <VocabularyDetail />
              </ProtectedRoute>
            </LazyRoute>
          }
        />

        {/* V1.1 社交版路由 */}
        <Route
          path="/social"
          element={
            <LazyRoute>
              <ProtectedRoute>
                <Social />
              </ProtectedRoute>
            </LazyRoute>
          }
        />
        <Route
          path="/friends"
          element={
            <LazyRoute>
              <ProtectedRoute>
                <Friends />
              </ProtectedRoute>
            </LazyRoute>
          }
        />
        <Route
          path="/challenges"
          element={
            <LazyRoute>
              <ProtectedRoute>
                <Challenges />
              </ProtectedRoute>
            </LazyRoute>
          }
        />
        <Route
          path="/challenges/:id/result"
          element={
            <LazyRoute>
              <ProtectedRoute>
                <ChallengeResult />
              </ProtectedRoute>
            </LazyRoute>
          }
        />
        <Route
          path="/groups"
          element={
            <LazyRoute>
              <ProtectedRoute>
                <Groups />
              </ProtectedRoute>
            </LazyRoute>
          }
        />
        <Route
          path="/groups/:id"
          element={
            <LazyRoute>
              <ProtectedRoute>
                <GroupDetail />
              </ProtectedRoute>
            </LazyRoute>
          }
        />
        
        {/* 默认重定向 */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
