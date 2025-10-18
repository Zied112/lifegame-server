const mongoose = require('mongoose');

const skillSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true
  },
  userId: {
    type: String,
    required: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  },
  category: {
    type: String,
    required: true,
    enum: ['technical', 'creative', 'fitness', 'social', 'intellectual', 'practical', 'emotional', 'spiritual']
  },
  level: {
    type: Number,
    default: 1,
    min: 1,
    max: 100
  },
  currentXP: {
    type: Number,
    default: 0,
    min: 0
  },
  totalXP: {
    type: Number,
    default: 0,
    min: 0
  },
  xpToNextLevel: {
    type: Number,
    default: 100,
    min: 1
  },
  practiceCount: {
    type: Number,
    default: 0,
    min: 0
  },
  totalPracticeTime: {
    type: Number,
    default: 0,
    min: 0
  },
  lastPracticedAt: {
    type: Date
  },
  currentStreak: {
    type: Number,
    default: 0,
    min: 0
  },
  bestStreak: {
    type: Number,
    default: 0,
    min: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  color: {
    type: String,
    default: '#6366F1'
  },
  icon: {
    type: String,
    default: 'star'
  },
  tags: [{
    type: String,
    trim: true
  }],
  milestones: [{
    level: Number,
    achievedAt: Date,
    title: String,
    description: String
  }],
  practiceHistory: [{
    date: {
      type: Date,
      default: Date.now
    },
    duration: {
      type: Number,
      min: 1
    },
    xpGained: {
      type: Number,
      min: 0
    },
    notes: String
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
skillSchema.index({ userId: 1, createdAt: -1 });
skillSchema.index({ userId: 1, category: 1 });
skillSchema.index({ userId: 1, isActive: 1 });
skillSchema.index({ userId: 1, level: -1 });
skillSchema.index({ lastPracticedAt: -1 });

// Virtual for progress percentage
skillSchema.virtual('progressPercentage').get(function() {
  return this.xpToNextLevel > 0 ? (this.currentXP / this.xpToNextLevel) * 100 : 0;
});

// Virtual for days since last practice
skillSchema.virtual('daysSinceLastPractice').get(function() {
  if (!this.lastPracticedAt) return null;
  const now = new Date();
  const diffTime = Math.abs(now - this.lastPracticedAt);
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
});

// Virtual for average practice time
skillSchema.virtual('averagePracticeTime').get(function() {
  return this.practiceCount > 0 ? Math.round(this.totalPracticeTime / this.practiceCount) : 0;
});

// Method to calculate XP required for level
skillSchema.methods.calculateXPForLevel = function(level) {
  return Math.floor(100 * Math.pow(1.15, level - 1));
};

// Method to add practice session
skillSchema.methods.addPractice = function(duration, notes = '') {
  const xpGained = Math.floor(duration / 5); // 1 XP per 5 minutes
  
  // Add to totals
  this.totalXP += xpGained;
  this.currentXP += xpGained;
  this.practiceCount += 1;
  this.totalPracticeTime += duration;
  
  // Check for level up
  while (this.currentXP >= this.xpToNextLevel && this.level < 100) {
    this.currentXP -= this.xpToNextLevel;
    this.level += 1;
    this.xpToNextLevel = this.calculateXPForLevel(this.level + 1);
    
    // Add milestone
    this.milestones.push({
      level: this.level,
      achievedAt: new Date(),
      title: `Level ${this.level} Achieved!`,
      description: `Reached level ${this.level} in ${this.name}`
    });
  }
  
  // Update streak
  this.updateStreak();
  
  // Add to practice history
  this.practiceHistory.push({
    date: new Date(),
    duration,
    xpGained,
    notes
  });
  
  // Keep only last 100 practice sessions
  if (this.practiceHistory.length > 100) {
    this.practiceHistory = this.practiceHistory.slice(-100);
  }
  
  this.lastPracticedAt = new Date();
  
  return { xpGained, leveledUp: this.level };
};

// Method to update streak
skillSchema.methods.updateStreak = function() {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const lastPractice = this.lastPracticedAt ? 
    new Date(this.lastPracticedAt.getFullYear(), this.lastPracticedAt.getMonth(), this.lastPracticedAt.getDate()) : 
    null;
  
  if (!lastPractice) {
    this.streakDays = 1;
  } else {
    const diffDays = Math.floor((today - lastPractice) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      // Same day, streak continues
      return;
    } else if (diffDays === 1) {
      // Next day, increment streak
      this.streakDays += 1;
    } else {
      // Gap in practice, reset streak
      this.streakDays = 1;
    }
  }
  
  // Update best streak
  if (this.streakDays > this.bestStreak) {
    this.bestStreak = this.streakDays;
  }
};

// Method to get recent practice sessions
skillSchema.methods.getRecentPractice = function(days = 7) {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - days);
  
  return this.practiceHistory.filter(session => session.date >= cutoffDate);
};

// Static method to get skills by category
skillSchema.statics.getByCategory = function(userId, category) {
  return this.find({ userId, category, isActive: true });
};

// Static method to get top skills by level
skillSchema.statics.getTopSkills = function(userId, limit = 5) {
  return this.find({ userId, isActive: true })
    .sort({ level: -1, totalXP: -1 })
    .limit(limit);
};

// Static method to get recently practiced skills
skillSchema.statics.getRecentlyPracticed = function(userId, limit = 5) {
  return this.find({ userId, isActive: true, lastPracticedAt: { $exists: true } })
    .sort({ lastPracticedAt: -1 })
    .limit(limit);
};

module.exports = mongoose.model('Skill', skillSchema);
