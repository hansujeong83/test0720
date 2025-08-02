import mongoose from 'mongoose';

export const connectMongoDB = async (): Promise<void> => {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/slostonly1_mongodb';
    
    await mongoose.connect(mongoUri, {
      maxPoolSize: 10, // Maintain up to 10 socket connections
      serverSelectionTimeoutMS: 5000, // Keep trying to send operations for 5 seconds
      socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
    });

    console.log('✅ MongoDB 데이터베이스 연결 성공');

    // Handle connection events
    mongoose.connection.on('error', (error) => {
      console.error('❌ MongoDB 연결 오류:', error);
    });

    mongoose.connection.on('disconnected', () => {
      console.log('⚠️ MongoDB 연결 끊어짐');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('✅ MongoDB 재연결 성공');
    });

  } catch (error) {
    console.error('❌ MongoDB 연결 실패:', error);
    // 개발 환경에서는 에러를 throw하지 않음
    if (process.env.NODE_ENV === 'production') {
      throw error;
    }
  }
};

export const closeMongoDB = async (): Promise<void> => {
  try {
    await mongoose.connection.close();
    console.log('MongoDB connection closed');
  } catch (error) {
    console.error('MongoDB close error:', error);
  }
};