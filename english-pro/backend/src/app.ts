import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';

import authRoutes from './routes/auth';
import userRoutes from './routes/user';
import wordRoutes from './routes/word';
import learningRoutes from './routes/learning';
import reviewRoutes from './routes/review';
import quizRoutes from './routes/quiz';
import vocabularyBookRoutes from './routes/vocabularyBook';
import vocabularyRoutes from './routes/vocabulary';
import dictationRoutes from './routes/dictation';
import leaderboardRoutes from './routes/leaderboard';
import friendsRoutes from './routes/friends';
import challengesRoutes from './routes/challenges';
import groupsRoutes from './routes/groups';
import activityFeedRoutes from './routes/activityFeed';
import privacyRoutes from './routes/privacy';

dotenv.config();

const app = express();

app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/words', wordRoutes);
app.use('/api/learning', learningRoutes);
app.use('/api/review', reviewRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/vocabulary-book', vocabularyBookRoutes);
app.use('/api/vocabulary', vocabularyRoutes);
app.use('/api/dictation', dictationRoutes);
app.use('/api/leaderboard', leaderboardRoutes);

// V1.1 社交版 API
app.use('/api/friends', friendsRoutes);
app.use('/api/challenges', challengesRoutes);
app.use('/api/groups', groupsRoutes);
app.use('/api/activity-feed', activityFeedRoutes);
app.use('/api/privacy', privacyRoutes);

app.use((req, res) => {
  res.status(404).json({ message: 'API endpoint not found' });
});

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

export default app;
