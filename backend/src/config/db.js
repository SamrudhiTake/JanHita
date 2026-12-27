import mongoose from 'mongoose';

export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set in backend/.env');
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    console.log('Connected to MongoDB:', mongoose.connection.host);
  } catch (err) {
    if (err.name === 'MongooseServerSelectionError') {
      console.error(
        '\n[MongoDB Atlas Error] Could not reach cluster0.rjlvpde.mongodb.net.\n' +
          'Fix: In MongoDB Atlas -> Security -> Network Access -> Add IP Address -> Allow Access From Anywhere (0.0.0.0/0).\n'
      );
    }
    throw err;
  }
}
