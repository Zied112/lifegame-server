const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: false, // Optional for guest users
    minlength: 6
  },
  level: {
    type: Number,
    default: 1,
    min: 1
  },
  totalXP: {
    type: Number,
    default: 0,
    min: 0
  },
  currentXP: {
    type: Number,
    default: 0,
    min: 0
  },
  xpToNextLevel: {
    type: Number,
    default: 100,
    min: 1
  },
  health: {
    type: Number,
    default: 100,
    min: 0,
    max: 100
  },
  mana: {
    type: Number,
    default: 50,
    min: 0,
    max: 100
  },
  gold: {
    type: Number,
    default: 0,
    min: 0
  },
  avatarUrl: {
    type: String,
    default: 'assets/images/default_avatar.png'
  },
  achievements: [{
    type: String
  }],
  stats: {
    type: Map,
    of: Number,
    default: new Map()
  },
  isGuest: {
    type: Boolean,
    default: false
  },
  lastLoginAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
userSchema.index({ email: 1 });
userSchema.index({ id: 1 });
userSchema.index({ createdAt: -1 });

// Virtual for progress percentage
userSchema.virtual('progressPercentage').get(function() {
  return this.xpToNextLevel > 0 ? (this.currentXP / this.xpToNextLevel) * 100 : 0;
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password') || !this.password) return next();
  
  try {
    const saltRounds = parseInt(process.env.BCRYPT_ROUNDS) || 12;
    this.password = await bcrypt.hash(this.password, saltRounds);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

// Add XP method
userSchema.methods.addXP = function(xp) {
  this.totalXP += xp;
  this.currentXP += xp;
  
  // Check for level up
  while (this.currentXP >= this.xpToNextLevel) {
    this.currentXP -= this.xpToNextLevel;
    this.level += 1;
    this.xpToNextLevel = this.calculateXPForLevel(this.level + 1);
  }
  
  return this;
};

// Calculate XP required for level
userSchema.methods.calculateXPForLevel = function(level) {
  return Math.floor(100 * Math.pow(1.2, level - 1));
};

// Add gold method
userSchema.methods.addGold = function(amount) {
  this.gold = Math.max(0, this.gold + amount);
  return this;
};

// Spend gold method
userSchema.methods.spendGold = function(amount) {
  if (this.gold >= amount) {
    this.gold -= amount;
    return true;
  }
  return false;
};

// Update health method
userSchema.methods.updateHealth = function(health) {
  this.health = Math.max(0, Math.min(100, health));
  return this;
};

// Update mana method
userSchema.methods.updateMana = function(mana) {
  this.mana = Math.max(0, Math.min(100, mana));
  return this;
};

// Transform output
userSchema.methods.toJSON = function() {
  const user = this.toObject();
  delete user.password;
  delete user.__v;
  return user;
};

module.exports = mongoose.model('User', userSchema);
