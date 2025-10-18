const Reward = require('../models/Reward');
const User = require('../models/User');
const { validationResult } = require('express-validator');

// @desc    Get all rewards (system + user rewards)
// @route   GET /api/rewards
// @access  Private
const getRewards = async (req, res) => {
  try {
    const { type, rarity, purchased, system } = req.query;
    
    let filter = {
      $or: [
        { userId: req.user.id },
        { isSystemReward: true }
      ]
    };
    
    if (type) filter.type = type;
    if (rarity) filter.rarity = rarity;
    if (purchased !== undefined) filter.isPurchased = purchased === 'true';
    if (system !== undefined) filter.isSystemReward = system === 'true';
    
    const rewards = await Reward.find(filter).sort({ 
      isSystemReward: -1, // System rewards first
      rarity: 1, 
      cost: 1 
    });
    
    res.json({
      success: true,
      count: rewards.length,
      data: rewards
    });
  } catch (error) {
    console.error('Get rewards error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get system rewards only
// @route   GET /api/rewards/system
// @access  Private
const getSystemRewards = async (req, res) => {
  try {
    const rewards = await Reward.getSystemRewards();
    
    res.json({
      success: true,
      count: rewards.length,
      data: rewards
    });
  } catch (error) {
    console.error('Get system rewards error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get user rewards only
// @route   GET /api/rewards/user
// @access  Private
const getUserRewards = async (req, res) => {
  try {
    const rewards = await Reward.getUserRewards(req.user.id);
    
    res.json({
      success: true,
      count: rewards.length,
      data: rewards
    });
  } catch (error) {
    console.error('Get user rewards error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get purchased rewards
// @route   GET /api/rewards/purchased
// @access  Private
const getPurchasedRewards = async (req, res) => {
  try {
    const rewards = await Reward.getPurchasedRewards(req.user.id);
    
    res.json({
      success: true,
      count: rewards.length,
      data: rewards
    });
  } catch (error) {
    console.error('Get purchased rewards error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get single reward
// @route   GET /api/rewards/:id
// @access  Private
const getReward = async (req, res) => {
  try {
    const reward = await Reward.findOne({ 
      id: req.params.id,
      $or: [
        { userId: req.user.id },
        { isSystemReward: true }
      ]
    });
    
    if (!reward) {
      return res.status(404).json({
        success: false,
        message: 'Reward not found'
      });
    }
    
    res.json({
      success: true,
      data: reward
    });
  } catch (error) {
    console.error('Get reward error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Create new reward (user only)
// @route   POST /api/rewards
// @access  Private
const createReward = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errors.array()
      });
    }
    
    const rewardData = {
      ...req.body,
      id: `reward_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId: req.user.id,
      isSystemReward: false // User rewards are never system rewards
    };
    
    const reward = new Reward(rewardData);
    await reward.save();
    
    res.status(201).json({
      success: true,
      message: 'Reward created successfully',
      data: reward
    });
  } catch (error) {
    console.error('Create reward error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Update reward (user rewards only)
// @route   PUT /api/rewards/:id
// @access  Private
const updateReward = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errors.array()
      });
    }
    
    const reward = await Reward.findOne({ 
      id: req.params.id, 
      userId: req.user.id,
      isSystemReward: false // Only user rewards can be updated
    });
    
    if (!reward) {
      return res.status(404).json({
        success: false,
        message: 'Reward not found or cannot be edited'
      });
    }
    
    // Update fields
    const allowedFields = [
      'name', 'description', 'type', 'rarity', 'cost', 'iconPath', 
      'effects', 'requirements'
    ];
    
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        reward[field] = req.body[field];
      }
    });
    
    await reward.save();
    
    res.json({
      success: true,
      message: 'Reward updated successfully',
      data: reward
    });
  } catch (error) {
    console.error('Update reward error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Delete reward (user rewards only)
// @route   DELETE /api/rewards/:id
// @access  Private
const deleteReward = async (req, res) => {
  try {
    const reward = await Reward.findOne({ 
      id: req.params.id, 
      userId: req.user.id,
      isSystemReward: false // Only user rewards can be deleted
    });
    
    if (!reward) {
      return res.status(404).json({
        success: false,
        message: 'Reward not found or cannot be deleted'
      });
    }
    
    await Reward.deleteOne({ id: req.params.id, userId: req.user.id });
    
    res.json({
      success: true,
      message: 'Reward deleted successfully'
    });
  } catch (error) {
    console.error('Delete reward error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Purchase reward
// @route   POST /api/rewards/:id/purchase
// @access  Private
const purchaseReward = async (req, res) => {
  try {
    const reward = await Reward.findOne({ 
      id: req.params.id,
      $or: [
        { userId: req.user.id },
        { isSystemReward: true }
      ]
    });
    
    if (!reward) {
      return res.status(404).json({
        success: false,
        message: 'Reward not found'
      });
    }
    
    if (!reward.canPurchase) {
      return res.status(400).json({
        success: false,
        message: 'Reward cannot be purchased'
      });
    }
    
    const user = await User.findOne({ id: req.user.id });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    try {
      reward.purchase(user);
      
      await Promise.all([
        reward.save(),
        user.save()
      ]);
      
      res.json({
        success: true,
        message: `Successfully purchased ${reward.name}!`,
        data: {
          reward,
          user: {
            id: user.id,
            gold: user.gold,
            level: user.level
          }
        }
      });
    } catch (purchaseError) {
      res.status(400).json({
        success: false,
        message: purchaseError.message
      });
    }
  } catch (error) {
    console.error('Purchase reward error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Apply reward effects
// @route   POST /api/rewards/:id/apply
// @access  Private
const applyReward = async (req, res) => {
  try {
    const reward = await Reward.findOne({ 
      id: req.params.id,
      $or: [
        { userId: req.user.id, isPurchased: true },
        { isSystemReward: true, isPurchased: true }
      ]
    });
    
    if (!reward) {
      return res.status(404).json({
        success: false,
        message: 'Reward not found or not purchased'
      });
    }
    
    if (!reward.isActive || reward.isExpired) {
      return res.status(400).json({
        success: false,
        message: 'Reward cannot be applied'
      });
    }
    
    const user = await User.findOne({ id: req.user.id });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    try {
      const effects = reward.applyEffects(user);
      
      await Promise.all([
        reward.save(),
        user.save()
      ]);
      
      res.json({
        success: true,
        message: `${reward.name} applied successfully!`,
        data: {
          reward,
          effects,
          user: {
            id: user.id,
            level: user.level,
            totalXP: user.totalXP,
            currentXP: user.currentXP,
            gold: user.gold,
            health: user.health,
            mana: user.mana
          }
        }
      });
    } catch (applyError) {
      res.status(400).json({
        success: false,
        message: applyError.message
      });
    }
  } catch (error) {
    console.error('Apply reward error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Initialize system rewards
// @route   POST /api/rewards/init-system
// @access  Private (Admin only - for development)
const initializeSystemRewards = async (req, res) => {
  try {
    const systemRewards = await Reward.createSystemRewards();
    
    res.json({
      success: true,
      message: 'System rewards initialized',
      data: systemRewards
    });
  } catch (error) {
    console.error('Initialize system rewards error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get reward statistics
// @route   GET /api/rewards/stats
// @access  Private
const getRewardStats = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const [
      totalRewards,
      userRewards,
      systemRewards,
      purchasedRewards,
      rewardsByType,
      rewardsByRarity
    ] = await Promise.all([
      Reward.countDocuments({
        $or: [{ userId }, { isSystemReward: true }]
      }),
      Reward.countDocuments({ userId }),
      Reward.countDocuments({ isSystemReward: true }),
      Reward.countDocuments({
        $or: [
          { userId, isPurchased: true },
          { isSystemReward: true, isPurchased: true }
        ]
      }),
      Reward.aggregate([
        {
          $match: {
            $or: [{ userId }, { isSystemReward: true }]
          }
        },
        { $group: { _id: '$type', count: { $sum: 1 } } }
      ]),
      Reward.aggregate([
        {
          $match: {
            $or: [{ userId }, { isSystemReward: true }]
          }
        },
        { $group: { _id: '$rarity', count: { $sum: 1 } } }
      ])
    ]);
    
    const stats = {
      total: totalRewards,
      user: userRewards,
      system: systemRewards,
      purchased: purchasedRewards,
      purchaseRate: totalRewards > 0 ? (purchasedRewards / totalRewards * 100).toFixed(1) : 0,
      byType: rewardsByType.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      byRarity: rewardsByRarity.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {})
    };
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get reward stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

module.exports = {
  getRewards,
  getSystemRewards,
  getUserRewards,
  getPurchasedRewards,
  getReward,
  createReward,
  updateReward,
  deleteReward,
  purchaseReward,
  applyReward,
  initializeSystemRewards,
  getRewardStats
};
