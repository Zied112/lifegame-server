const mongoose = require('mongoose');

const questSchema = new mongoose.Schema({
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
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 200
  },
  description: {
    type: String,
    trim: true,
    maxlength: 1000
  },
  type: {
    type: String,
    required: true,
    enum: ['daily', 'weekly', 'oneTime', 'recurring'],
    default: 'oneTime'
  },
  category: {
    type: String,
    required: true,
    enum: ['fitness', 'learning', 'productivity', 'social', 'creativity', 'health', 'finance', 'personal']
  },
  difficulty: {
    type: String,
    required: true,
    enum: ['easy', 'medium', 'hard', 'epic'],
    default: 'medium'
  },
  status: {
    type: String,
    required: true,
    enum: ['active', 'completed', 'paused', 'failed'],
    default: 'active'
  },
  frequency: {
    type: String,
    required: true,
    enum: ['daily', 'weekly', 'monthly', 'once'],
    default: 'once'
  },
  currentProgress: {
    type: Number,
    default: 0,
    min: 0
  },
  targetProgress: {
    type: Number,
    default: 1,
    min: 1
  },
  xpReward: {
    type: Number,
    required: true,
    min: 1
  },
  goldReward: {
    type: Number,
    required: true,
    min: 0
  },
  healthCost: {
    type: Number,
    default: 0,
    min: 0
  },
  manaCost: {
    type: Number,
    default: 0,
    min: 0
  },
  dueDate: {
    type: Date
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isCompleted: {
    type: Boolean,
    default: false
  },
  completedAt: {
    type: Date
  },
  lastResetAt: {
    type: Date,
    default: Date.now
  },
  streakCount: {
    type: Number,
    default: 0,
    min: 0
  },
  tags: [{
    type: String,
    trim: true
  }],
  notes: {
    type: String,
    maxlength: 500
  },
  metadata: {
    type: Map,
    of: mongoose.Schema.Types.Mixed,
    default: {}
  },
  linkedSkillId: {
    type: String,
    default: null
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
questSchema.index({ userId: 1, createdAt: -1 });
questSchema.index({ userId: 1, category: 1 });
questSchema.index({ userId: 1, isActive: 1 });
questSchema.index({ userId: 1, isCompleted: 1 });
questSchema.index({ userId: 1, frequency: 1 });
questSchema.index({ dueDate: 1 });

// Virtual for progress percentage
questSchema.virtual('progressPercentage').get(function() {
  return this.targetProgress > 0 ? (this.currentProgress / this.targetProgress) : 0;
});

// Virtual for overdue status
questSchema.virtual('isOverdue').get(function() {
  return this.dueDate && new Date() > this.dueDate && !this.isCompleted;
});

// Virtual for difficulty color
questSchema.virtual('difficultyColor').get(function() {
  const colors = {
    easy: '#10B981',
    medium: '#F59E0B',
    hard: '#EF4444',
    epic: '#8B5CF6'
  };
  return colors[this.difficulty] || colors.medium;
});

// Method to check if quest can be completed
questSchema.methods.canComplete = function() {
  return this.isActive && !this.isCompleted && this.currentProgress >= this.targetProgress;
};

// Method to complete quest
questSchema.methods.complete = function() {
  if (this.canComplete()) {
    this.isCompleted = true;
    this.status = 'completed';  // Also update the status field
    this.completedAt = new Date();
    this.currentProgress = this.targetProgress;
    this.streakCount += 1;
    return true;
  }
  return false;
};

// Method to update progress
questSchema.methods.updateProgress = function(progress) {
  this.currentProgress = Math.max(0, Math.min(this.targetProgress, progress));
  
  // Auto-complete if target reached
  if (this.currentProgress >= this.targetProgress && !this.isCompleted) {
    this.complete();
  }
  
  return this;
};

// Method to reset for recurring quests
questSchema.methods.resetForRecurrence = function() {
  if (this.frequency !== 'once') {
    this.isCompleted = false;
    this.completedAt = null;
    this.currentProgress = 0;
    this.lastResetAt = new Date();
    
    // Update due date based on frequency
    if (this.dueDate) {
      const now = new Date();
      switch (this.frequency) {
        case 'daily':
          this.dueDate = new Date(now.getTime() + 24 * 60 * 60 * 1000);
          break;
        case 'weekly':
          this.dueDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
          break;
        case 'monthly':
          this.dueDate = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());
          break;
      }
    }
  }
  return this;
};

// Static method to get quests by category
questSchema.statics.getByCategory = function(userId, category) {
  return this.find({ userId, category, isActive: true });
};

// Static method to get active quests
questSchema.statics.getActive = function(userId) {
  return this.find({ userId, isActive: true });
};

// Static method to get completed quests
questSchema.statics.getCompleted = function(userId) {
  return this.find({ userId, isCompleted: true });
};

// Static method to get overdue quests
questSchema.statics.getOverdue = function(userId) {
  const now = new Date();
  return this.find({
    userId,
    isActive: true,
    isCompleted: false,
    dueDate: { $lt: now }
  });
};

module.exports = mongoose.model('Quest', questSchema);
