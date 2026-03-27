const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const options = {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    };

    const conn = await mongoose.connect(process.env.MONGODB_URI, options);

    console.log(`MongoDB Connected: ${conn.connection.host}`);
    console.log(`Database: ${conn.connection.name}`);
  } catch (error) {
    console.error(`Error connecting to MongoDB: ${error.message}`);
    console.error('\nPossible solutions:');
    console.error('1. Check if your IP is whitelisted in MongoDB Atlas Network Access');
    console.error('2. Verify your MongoDB URI is correct');
    console.error('3. Check your internet connection');
    console.error('4. If using SRV format (mongodb+srv://), try using Standard format instead\n');
    process.exit(1);
  }
};

module.exports = connectDB;
