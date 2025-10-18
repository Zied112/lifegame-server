const Quest = require('../models/Quest');
const User = require('../models/User');
const { validationResult } = require('express-validator');

// @desc    Get all quests for user
// @route   GET /api/quests
// @access  Private
const getQuests = async (req, res) => {
  try {
    const { category, status, frequency } = req.query;
    
    let filter = { userId: req.user.id };
    
    if (category) filter.category = category;
    if (status === 'active') {
      filter.isActive = true;
      filter.isCompleted = false;
    } else if (status === 'completed') {
      filter.isCompleted = true;
    } else if (status === 'overdue') {
      filter.isActive = true;
      filter.isCompleted = false;
      filter.dueDate = { $lt: new Date() };
    } else if (!status) {
      // By default, only return active (non-completed) quests
      filter.isCompleted = false;
    }
    if (frequency) filter.frequency = frequency;
    
    const quests = await Quest.find(filter).sort({ createdAt: -1 });
    
    res.json({
      success: true,
      count: quests.length,
      data: quests
    });
  } catch (error) {
    console.error('Get quests error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get single quest
// @route   GET /api/quests/:id
// @access  Private
const getQuest = async (req, res) => {
  try {
    const quest = await Quest.findOne({ 
      id: req.params.id, 
      userId: req.user.id 
    });
    
    if (!quest) {
      return res.status(404).json({
        success: false,
        message: 'Quest not found'
      });
    }
    
    res.json({
      success: true,
      data: quest
    });
  } catch (error) {
    console.error('Get quest error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Create new quest
// @route   POST /api/quests
// @access  Private
const createQuest = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errors.array()
      });
    }
    
    const questData = {
      ...req.body,
      id: `quest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId: req.user.id
    };
    
    const quest = new Quest(questData);
    await quest.save();
    
    res.status(201).json({
      success: true,
      message: 'Quest created successfully',
      data: quest
    });
  } catch (error) {
    console.error('Create quest error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Update quest
// @route   PUT /api/quests/:id
// @access  Private
const updateQuest = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errors.array()
      });
    }
    
    const quest = await Quest.findOne({ 
      id: req.params.id, 
      userId: req.user.id 
    });
    
    if (!quest) {
      return res.status(404).json({
        success: false,
        message: 'Quest not found'
      });
    }
    
    // Update fields
    const allowedFields = [
      'title', 'description', 'category', 'difficulty', 'frequency',
      'targetProgress', 'xpReward', 'goldReward', 'dueDate', 'tags', 'notes'
    ];
    
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        quest[field] = req.body[field];
      }
    });
    
    await quest.save();
    
    res.json({
      success: true,
      message: 'Quest updated successfully',
      data: quest
    });
  } catch (error) {
    console.error('Update quest error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Delete quest
// @route   DELETE /api/quests/:id
// @access  Private
const deleteQuest = async (req, res) => {
  try {
    const quest = await Quest.findOne({ 
      id: req.params.id, 
      userId: req.user.id 
    });
    
    if (!quest) {
      return res.status(404).json({
        success: false,
        message: 'Quest not found'
      });
    }
    
    await Quest.deleteOne({ id: req.params.id, userId: req.user.id });
    
    res.json({
      success: true,
      message: 'Quest deleted successfully'
    });
  } catch (error) {
    console.error('Delete quest error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Update quest progress
// @route   PUT /api/quests/:id/progress
// @access  Private
const updateQuestProgress = async (req, res) => {
  try {
    const { progress } = req.body;
    
    if (progress === undefined || progress < 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid progress value'
      });
    }
    
    const quest = await Quest.findOne({ 
      id: req.params.id, 
      userId: req.user.id 
    });
    
    if (!quest) {
      return res.status(404).json({
        success: false,
        message: 'Quest not found'
      });
    }
    
    if (!quest.isActive) {
      return res.status(400).json({
        success: false,
        message: 'Quest is not active'
      });
    }
    
    const wasCompleted = quest.isCompleted;
    quest.updateProgress(progress);
    await quest.save();
    
    let response = {
      success: true,
      message: 'Progress updated',
      data: quest
    };
    
    // If quest was just completed, award XP and gold
    if (!wasCompleted && quest.isCompleted) {
      const user = await User.findOne({ id: req.user.id });
      if (user) {
        user.addXP(quest.xpReward);
        user.addGold(quest.goldReward);
        await user.save();
        
        response.message = 'Quest completed! Rewards awarded.';
        response.rewards = {
          xp: quest.xpReward,
          gold: quest.goldReward
        };
        response.user = user;
      }
    }
    
    res.json(response);
  } catch (error) {
    console.error('Update quest progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Complete quest
// @route   POST /api/quests/:id/complete
// @access  Private
const completeQuest = async (req, res) => {
  try {
    console.log('Completing quest:', {
      questId: req.params.id,
      userId: req.user?.id,
      userExists: !!req.user
    });
    
    // First try to find the quest without user filter to see if it exists at all
    const questExists = await Quest.findOne({ id: req.params.id });
    console.log('Quest exists:', !!questExists);
    
    const quest = await Quest.findOne({ 
      id: req.params.id, 
      userId: req.user.id 
    });
    
    console.log('Quest found with user filter:', !!quest);
    
    if (!quest) {
      return res.status(404).json({
        success: false,
        message: 'Quest not found',
        debug: {
          questId: req.params.id,
          userId: req.user?.id,
          questExists: !!questExists
        }
      });
    }
    
    // Auto-complete quest if progress is at target but not marked complete
    if (!quest.isCompleted && quest.isActive && quest.currentProgress >= quest.targetProgress) {
      quest.currentProgress = quest.targetProgress;
    }
    
    // Allow manual completion by setting progress to target if quest is active
    if (!quest.isCompleted && quest.isActive && quest.currentProgress < quest.targetProgress) {
      quest.currentProgress = quest.targetProgress;
    }
    
    if (!quest.canComplete()) {
      return res.status(400).json({
        success: false,
        message: 'Quest cannot be completed',
        debug: {
          isActive: quest.isActive,
          isCompleted: quest.isCompleted,
          currentProgress: quest.currentProgress,
          targetProgress: quest.targetProgress,
          progressMet: quest.currentProgress >= quest.targetProgress
        }
      });
    }
    
    quest.complete();
    await quest.save();
    
    // Award XP and gold to user
    const user = await User.findOne({ id: req.user.id });
    if (user) {
      user.addXP(quest.xpReward);
      user.addGold(quest.goldReward);
      await user.save();
    }
    
    res.json({
      success: true,
      message: 'Quest completed! Rewards awarded.',
      data: quest,
      rewards: {
        xp: quest.xpReward,
        gold: quest.goldReward
      },
      user
    });
  } catch (error) {
    console.error('Complete quest error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Reset quest (for recurring quests)
// @route   POST /api/quests/:id/reset
// @access  Private
const resetQuest = async (req, res) => {
  try {
    const quest = await Quest.findOne({ 
      id: req.params.id, 
      userId: req.user.id 
    });
    
    if (!quest) {
      return res.status(404).json({
        success: false,
        message: 'Quest not found'
      });
    }
    
    if (quest.frequency === 'once') {
      return res.status(400).json({
        success: false,
        message: 'Cannot reset one-time quest'
      });
    }
    
    quest.resetForRecurrence();
    await quest.save();
    
    res.json({
      success: true,
      message: 'Quest reset successfully',
      data: quest
    });
  } catch (error) {
    console.error('Reset quest error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get quest statistics
// @route   GET /api/quests/stats
// @access  Private
const getQuestStats = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const [
      totalQuests,
      activeQuests,
      completedQuests,
      overdueQuests,
      questsByCategory,
      questsByDifficulty
    ] = await Promise.all([
      Quest.countDocuments({ userId }),
      Quest.countDocuments({ userId, isActive: true, isCompleted: false }),
      Quest.countDocuments({ userId, isCompleted: true }),
      Quest.countDocuments({ 
        userId, 
        isActive: true, 
        isCompleted: false, 
        dueDate: { $lt: new Date() } 
      }),
      Quest.aggregate([
        { $match: { userId } },
        { $group: { _id: '$category', count: { $sum: 1 } } }
      ]),
      Quest.aggregate([
        { $match: { userId } },
        { $group: { _id: '$difficulty', count: { $sum: 1 } } }
      ])
    ]);
    
    const stats = {
      total: totalQuests,
      active: activeQuests,
      completed: completedQuests,
      overdue: overdueQuests,
      completionRate: totalQuests > 0 ? (completedQuests / totalQuests * 100).toFixed(1) : 0,
      byCategory: questsByCategory.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      byDifficulty: questsByDifficulty.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {})
    };
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get quest stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

module.exports = {
  getQuests,
  getQuest,
  createQuest,
  updateQuest,
  deleteQuest,
  updateQuestProgress,
  completeQuest,
  resetQuest,
  getQuestStats
};
