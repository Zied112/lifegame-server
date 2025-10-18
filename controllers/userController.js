const User = require('../models/User');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');

// Generate JWT token
const generateToken = (userId) => {
  const jwtSecret = process.env.JWT_SECRET || 'lifegame-dev-secret-key';
  return jwt.sign({ userId }, jwtSecret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });
};

// @desc    Get default user with token (auto-login)
// @route   GET /api/users/default
// @access  Public
const getDefaultUser = async (req, res) => {
  try {
    // Always get or create the default user
    let user = await User.findOne({ id: 'default_user' });
    
    // If no default user exists, create one
    if (!user) {
      user = new User({
        id: 'default_user',
        name: 'Player',
        email: 'player@lifegame.com'
      });
      await user.save();
    }
    
    // Generate token for the default user
    const token = generateToken(user.id);
    
    res.json({
      success: true,
      message: 'Default user retrieved',
      data: {
        user,
        token
      }
    });
  } catch (error) {
    console.error('Get default user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findOne({ id: req.user.id });
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    res.json({
      success: true,
      data: user
    });
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
const updateUserProfile = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errors.array()
      });
    }
    
    const user = await User.findOne({ id: req.user.id });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Update all provided fields
    Object.keys(req.body).forEach(key => {
      if (req.body[key] !== undefined && key !== 'id') {
        user[key] = req.body[key];
      }
    });
    
    await user.save();
    
    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: user
    });
  } catch (error) {
    console.error('Update user profile error:', error);
    
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Add XP to user
// @route   POST /api/users/add-xp
// @access  Private
const addXP = async (req, res) => {
  try {
    const { xp } = req.body;
    
    if (!xp || xp <= 0) {
      return res.status(400).json({
        success: false,
        message: 'XP must be a positive number'
      });
    }
    
    const user = await User.findOne({ id: req.user.id });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    const result = user.addXP(xp);
    await user.save();
    
    res.json({
      success: true,
      message: `Added ${xp} XP!`,
      data: {
        user,
        xpAdded: xp,
        leveledUp: result.leveledUp,
        newLevel: result.newLevel
      }
    });
  } catch (error) {
    console.error('Add XP error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Add gold to user
// @route   POST /api/users/add-gold
// @access  Private
const addGold = async (req, res) => {
  try {
    const { gold } = req.body;
    
    if (!gold || gold <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid gold amount'
      });
    }
    
    const user = await User.findOne({ id: req.user.id });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    user.addGold(gold);
    await user.save();
    
    res.json({
      success: true,
      message: `Added ${gold} gold`,
      data: {
        user,
        goldAdded: gold
      }
    });
  } catch (error) {
    console.error('Add gold error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Spend gold
// @route   POST /api/users/spend-gold
// @access  Private
const spendGold = async (req, res) => {
  try {
    const { gold } = req.body;
    
    if (!gold || gold <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid gold amount'
      });
    }
    
    const user = await User.findOne({ id: req.user.id });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    if (!user.spendGold(gold)) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient gold'
      });
    }
    
    await user.save();
    
    res.json({
      success: true,
      message: `Spent ${gold} gold`,
      data: {
        user,
        goldSpent: gold
      }
    });
  } catch (error) {
    console.error('Spend gold error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Update health
// @route   PUT /api/users/health
// @access  Private
const updateHealth = async (req, res) => {
  try {
    const { health } = req.body;
    
    if (health === undefined || health < 0 || health > 100) {
      return res.status(400).json({
        success: false,
        message: 'Health must be between 0 and 100'
      });
    }
    
    const user = await User.findOne({ id: req.user.id });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    user.updateHealth(health);
    await user.save();
    
    res.json({
      success: true,
      message: 'Health updated',
      data: user
    });
  } catch (error) {
    console.error('Update health error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Update mana
// @route   PUT /api/users/mana
// @access  Private
const updateMana = async (req, res) => {
  try {
    const { mana } = req.body;
    
    if (mana === undefined || mana < 0 || mana > 100) {
      return res.status(400).json({
        success: false,
        message: 'Mana must be between 0 and 100'
      });
    }
    
    const user = await User.findOne({ id: req.user.id });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    user.updateMana(mana);
    await user.save();
    
    res.json({
      success: true,
      message: 'Mana updated',
      data: user
    });
  } catch (error) {
    console.error('Update mana error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Create or get guest user
// @route   POST /api/users/guest
// @access  Public
const createGuestUser = async (req, res) => {
  try {
    const guestId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const user = new User({
      id: guestId,
      name: 'Guest Player',
      email: `${guestId}@guest.local`,
      isGuest: true
    });
    
    await user.save();
    
    const token = generateToken(user.id);
    
    res.status(201).json({
      success: true,
      message: 'Guest user created',
      data: {
        user,
        token
      }
    });
  } catch (error) {
    console.error('Create guest user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get user stats
// @route   GET /api/users/stats
// @access  Private
const getUserStats = async (req, res) => {
  try {
    const user = await User.findOne({ id: req.user.id });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
    
    // Calculate additional stats
    const stats = {
      level: user.level,
      totalXP: user.totalXP,
      currentXP: user.currentXP,
      xpToNextLevel: user.xpToNextLevel,
      progressPercentage: user.progressPercentage,
      gold: user.gold,
      health: user.health,
      mana: user.mana,
      achievements: user.achievements.length,
      customStats: Object.fromEntries(user.stats)
    };
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

module.exports = {
  getUserProfile,
  updateUserProfile,
  addXP,
  addGold,
  spendGold,
  updateHealth,
  updateMana,
  getDefaultUser,
  getUserStats
};
