const mongoose = require('mongoose');

const rewardSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    unique: true
  },
  userId: {
    type: String,
    required: false, // System rewards don't have userId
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
    required: true,
    trim: true,
    maxlength: 500
  },
  type: {
    type: String,
    required: true,
    enum: ['cosmetic', 'powerUp', 'unlock', 'currency', 'experience', 'special']
  },
  rarity: {
    type: String,
    required: true,
    enum: ['common', 'uncommon', 'rare', 'epic', 'legendary'],
    default: 'common'
  },
  cost: {
    type: Number,
    required: true,
    min: 0
  },
  iconPath: {
    type: String,
    required: true
  },
  effects: {
    type: Map,
    of: mongoose.Schema.Types.Mixed,
    default: new Map()
  },
  isUnlocked: {
    type: Boolean,
    default: false
  },
  isPurchased: {
    type: Boolean,
    default: false
  },
  unlockedAt: {
    type: Date
  },
  purchasedAt: {
    type: Date
  },
  requirements: [{
    type: String
  }],
  isSystemReward: {
    type: Boolean,
    default: false
  },
  usesRemaining: {
    type: Number,
    min: 0
  },
  expiresAt: {
    type: Date
  }
}, {
  timestamps: true,
  toJSON: { 
    virtuals: true,
    transform: function(doc, ret) {
      // Convert string enums to indices for Flutter compatibility
      const typeMap = {
        'cosmetic': 0,
        'powerUp': 1,
        'unlock': 2,
        'currency': 3,
        'experience': 4,
        'special': 5
      };
      
      const rarityMap = {
        'common': 0,
        'uncommon': 1,
        'rare': 2,
        'epic': 3,
        'legendary': 4
      };
      
      ret.type = typeMap[ret.type] !== undefined ? typeMap[ret.type] : ret.type;
      ret.rarity = rarityMap[ret.rarity] !== undefined ? rarityMap[ret.rarity] : ret.rarity;
      
      return ret;
    }
  },
  toObject: { virtuals: true }
});

// Indexes
rewardSchema.index({ userId: 1, createdAt: -1 });
rewardSchema.index({ userId: 1, type: 1 });
rewardSchema.index({ userId: 1, rarity: 1 });
rewardSchema.index({ userId: 1, isPurchased: 1 });
rewardSchema.index({ isSystemReward: 1 });
rewardSchema.index({ expiresAt: 1 });

// Virtual for rarity color
rewardSchema.virtual('rarityColor').get(function() {
  const colors = {
    common: '#9CA3AF',
    uncommon: '#10B981',
    rare: '#3B82F6',
    epic: '#8B5CF6',
    legendary: '#F59E0B'
  };
  return colors[this.rarity] || colors.common;
});

// Virtual for can purchase
rewardSchema.virtual('canPurchase').get(function() {
  return this.isUnlocked && !this.isPurchased;
});

// Virtual for can delete
rewardSchema.virtual('canDelete').get(function() {
  return !this.isSystemReward;
});

// Virtual for can edit
rewardSchema.virtual('canEdit').get(function() {
  return !this.isSystemReward;
});

// Virtual for is active
rewardSchema.virtual('isActive').get(function() {
  return this.usesRemaining === null || this.usesRemaining === undefined || this.usesRemaining > 0;
});

// Virtual for is expired
rewardSchema.virtual('isExpired').get(function() {
  return this.expiresAt && new Date() > this.expiresAt;
});

// Method to purchase reward
rewardSchema.methods.purchase = function(user) {
  if (!this.canPurchase) {
    throw new Error('Reward cannot be purchased');
  }
  
  if (user.gold < this.cost) {
    throw new Error('Insufficient gold');
  }
  
  // Check requirements
  for (const requirement of this.requirements) {
    if (!this.checkRequirement(requirement, user)) {
      throw new Error(`Requirement not met: ${requirement}`);
    }
  }
  
  // Deduct gold and mark as purchased
  user.spendGold(this.cost);
  this.isPurchased = true;
  this.purchasedAt = new Date();
  
  return this;
};

// Method to check requirement
rewardSchema.methods.checkRequirement = function(requirement, user) {
  // Parse requirement string (e.g., "reach_level_5", "complete_50_quests")
  const [type, value] = requirement.split('_');
  
  switch (type) {
    case 'reach':
      if (requirement.includes('level')) {
        const requiredLevel = parseInt(value);
        return user.level >= requiredLevel;
      }
      break;
    case 'complete':
      if (requirement.includes('quests')) {
        const requiredQuests = parseInt(value);
        // This would need to be checked against quest completion stats
        return user.stats?.get('completedQuests') >= requiredQuests;
      }
      break;
    default:
      return true;
  }
  
  return false;
};

// Method to apply reward effects
rewardSchema.methods.applyEffects = function(user) {
  if (!this.isPurchased || !this.isActive || this.isExpired) {
    throw new Error('Reward cannot be applied');
  }
  
  const effects = this.effects;
  const results = {};
  
  // Handle different effect types
  if (effects.has('instant_xp')) {
    const xpAmount = effects.get('instant_xp');
    user.addXP(xpAmount);
    results.xpGained = xpAmount;
  }
  
  if (effects.has('instant_gold')) {
    const goldAmount = effects.get('instant_gold');
    user.addGold(goldAmount);
    results.goldGained = goldAmount;
  }
  
  if (effects.has('health_boost')) {
    const healthAmount = effects.get('health_boost');
    user.updateHealth(user.health + healthAmount);
    results.healthRestored = healthAmount;
  }
  
  if (effects.has('mana_boost')) {
    const manaAmount = effects.get('mana_boost');
    user.updateMana(user.mana + manaAmount);
    results.manaRestored = manaAmount;
  }
  
  // Handle multiplier effects (these would be tracked separately)
  if (effects.has('xp_multiplier') || effects.has('gold_multiplier')) {
    results.multiplierActivated = true;
  }
  
  // Decrement uses if applicable
  if (this.usesRemaining !== null && this.usesRemaining !== undefined) {
    this.usesRemaining = Math.max(0, this.usesRemaining - 1);
  }
  
  return results;
};

// Static method to get system rewards
rewardSchema.statics.getSystemRewards = function() {
  return this.find({ isSystemReward: true });
};

// Static method to get user rewards
rewardSchema.statics.getUserRewards = function(userId) {
  return this.find({ userId, isSystemReward: false });
};

// Static method to get purchased rewards
rewardSchema.statics.getPurchasedRewards = function(userId) {
  return this.find({ 
    $or: [
      { userId, isPurchased: true },
      { isSystemReward: true, isPurchased: true }
    ]
  });
};

// Static method to get rewards by type
rewardSchema.statics.getByType = function(userId, type) {
  return this.find({ 
    $or: [
      { userId, type },
      { isSystemReward: true, type }
    ]
  });
};

// Static method to get rewards by rarity
rewardSchema.statics.getByRarity = function(userId, rarity) {
  return this.find({ 
    $or: [
      { userId, rarity },
      { isSystemReward: true, rarity }
    ]
  });
};

// Static method to create system rewards
rewardSchema.statics.createSystemRewards = async function() {
  const systemRewards = [
    {
      id: 'system_xp_boost_2x',
      name: '2x XP Boost',
      description: 'Double XP for the next 3 completed quests',
      type: 'powerUp',
      rarity: 'rare',
      cost: 250,
      iconPath: 'assets/icons/xp_boost.png',
      effects: new Map([
        ['xp_multiplier', 2.0],
        ['duration', 3]
      ]),
      isSystemReward: true,
      isUnlocked: true,
      usesRemaining: 3
    },
    {
      id: 'system_xp_boost_3x',
      name: '3x XP Boost',
      description: 'Triple XP for the next 2 completed quests',
      type: 'powerUp',
      rarity: 'epic',
      cost: 500,
      iconPath: 'assets/icons/xp_boost.png',
      effects: new Map([
        ['xp_multiplier', 3.0],
        ['duration', 2]
      ]),
      isSystemReward: true,
      isUnlocked: true,
      usesRemaining: 2
    },
    {
      id: 'system_gold_boost_2x',
      name: '2x Gold Boost',
      description: 'Double gold for the next 5 completed quests',
      type: 'powerUp',
      rarity: 'rare',
      cost: 200,
      iconPath: 'assets/icons/gold_boost.png',
      effects: new Map([
        ['gold_multiplier', 2.0],
        ['duration', 5]
      ]),
      isSystemReward: true,
      isUnlocked: true,
      usesRemaining: 5
    },
    {
      id: 'system_mega_boost',
      name: 'Mega Boost',
      description: '2x XP and Gold for next 3 quests',
      type: 'special',
      rarity: 'legendary',
      cost: 800,
      iconPath: 'assets/icons/mega_boost.png',
      effects: new Map([
        ['xp_multiplier', 2.0],
        ['gold_multiplier', 2.0],
        ['duration', 3]
      ]),
      isSystemReward: true,
      isUnlocked: true,
      usesRemaining: 3
    }
  ];
  
  // Insert system rewards if they don't exist
  for (const rewardData of systemRewards) {
    await this.findOneAndUpdate(
      { id: rewardData.id },
      rewardData,
      { upsert: true, new: true }
    );
  }
  
  return systemRewards;
};

module.exports = mongoose.model('Reward', rewardSchema);
