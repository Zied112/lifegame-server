const mongoose = require('mongoose');
const Reward = require('../models/Reward');
require('dotenv').config();

async function setupDatabase() {
  try {
    console.log('🔄 Setting up LifeGame database...');
    
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/lifegame', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log('✅ Connected to MongoDB');
    
    // Initialize system rewards
    console.log('🎁 Initializing system rewards...');
    await Reward.createSystemRewards();
    console.log('✅ System rewards initialized');
    
    // Create indexes
    console.log('📊 Creating database indexes...');
    
    // User indexes
    await mongoose.connection.db.collection('users').createIndex({ email: 1 }, { unique: true });
    await mongoose.connection.db.collection('users').createIndex({ id: 1 }, { unique: true });
    
    // Quest indexes
    await mongoose.connection.db.collection('quests').createIndex({ userId: 1, createdAt: -1 });
    await mongoose.connection.db.collection('quests').createIndex({ userId: 1, category: 1 });
    await mongoose.connection.db.collection('quests').createIndex({ userId: 1, isActive: 1 });
    
    // Skill indexes
    await mongoose.connection.db.collection('skills').createIndex({ userId: 1, createdAt: -1 });
    await mongoose.connection.db.collection('skills').createIndex({ userId: 1, category: 1 });
    
    // Reward indexes
    await mongoose.connection.db.collection('rewards').createIndex({ userId: 1, createdAt: -1 });
    await mongoose.connection.db.collection('rewards').createIndex({ isSystemReward: 1 });
    
    console.log('✅ Database indexes created');
    
    console.log('🎉 Database setup completed successfully!');
    console.log('');
    console.log('📍 Your LifeGame API server is ready to use:');
    console.log(`   - Health check: http://localhost:${process.env.PORT || 3000}/api/health`);
    console.log(`   - API base URL: http://localhost:${process.env.PORT || 3000}/api`);
    console.log('');
    console.log('🚀 Start the server with: npm start or npm run dev');
    
  } catch (error) {
    console.error('❌ Database setup failed:', error);
    process.exit(1);
  } finally {
    await mongoose.connection.close();
    console.log('📦 Database connection closed');
  }
}

// Run setup if called directly
if (require.main === module) {
  setupDatabase();
}

module.exports = setupDatabase;
