import dotenv from 'dotenv';

import app from './app';
import { testConnection } from './utils/db';

dotenv.config();

const PORT = process.env.PORT || 3001;

const startServer = async () => {
  const dbConnected = await testConnection();
  if (!dbConnected) {
    console.warn('⚠️ Database connection failed. Server will start but database operations may fail.');
    console.warn('Please check your MySQL configuration in .env file');
  }

  app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log('📚 EnglishPro API Server');
    console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);
    if (!dbConnected) {
      console.log('\n⚠️  WARNING: Database not connected. Please:');
      console.log('   1. Ensure MySQL is running');
      console.log('   2. Check DB_PASSWORD in .env file');
      console.log('   3. Run: mysql -u root -p < database/schema.sql');
    }
  });
};

startServer();
