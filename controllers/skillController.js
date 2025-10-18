const Skill = require('../models/Skill');
const User = require('../models/User');
const { validationResult } = require('express-validator');

// @desc    Get all skills for user
// @route   GET /api/skills
// @access  Private
const getSkills = async (req, res) => {
  try {
    const { category, active } = req.query;
    
    let filter = { userId: req.user.id };
    
    if (category) filter.category = category;
    if (active !== undefined) filter.isActive = active === 'true';
    
    const skills = await Skill.find(filter).sort({ level: -1, totalXP: -1 });
    
    res.json({
      success: true,
      count: skills.length,
      data: skills
    });
  } catch (error) {
    console.error('Get skills error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get single skill
// @route   GET /api/skills/:id
// @access  Private
const getSkill = async (req, res) => {
  try {
    const skill = await Skill.findOne({ 
      id: req.params.id, 
      userId: req.user.id 
    });
    
    if (!skill) {
      return res.status(404).json({
        success: false,
        message: 'Skill not found'
      });
    }
    
    res.json({
      success: true,
      data: skill
    });
  } catch (error) {
    console.error('Get skill error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Create new skill
// @route   POST /api/skills
// @access  Private
const createSkill = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errors.array()
      });
    }
    
    const skillData = {
      ...req.body,
      id: `skill_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId: req.user.id
    };
    
    const skill = new Skill(skillData);
    await skill.save();
    
    res.status(201).json({
      success: true,
      message: 'Skill created successfully',
      data: skill
    });
  } catch (error) {
    console.error('Create skill error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Update skill
// @route   PUT /api/skills/:id
// @access  Private
const updateSkill = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: errors.array()
      });
    }
    
    const skill = await Skill.findOne({ 
      id: req.params.id, 
      userId: req.user.id 
    });
    
    if (!skill) {
      return res.status(404).json({
        success: false,
        message: 'Skill not found'
      });
    }
    
    // Update fields
    const allowedFields = [
      'name', 'description', 'category', 'color', 'icon', 'tags', 'isActive',
      'level', 'currentXP', 'totalXP', 'xpToNextLevel', 'lastPracticed',
      'practiceCount', 'totalPracticeTime', 'streakDays', 'bestStreak'
    ];
    
    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        skill[field] = req.body[field];
      }
    });
    
    await skill.save();
    
    res.json({
      success: true,
      message: 'Skill updated successfully',
      data: skill
    });
  } catch (error) {
    console.error('Update skill error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Delete skill
// @route   DELETE /api/skills/:id
// @access  Private
const deleteSkill = async (req, res) => {
  try {
    const skill = await Skill.findOne({ 
      id: req.params.id, 
      userId: req.user.id 
    });
    
    if (!skill) {
      return res.status(404).json({
        success: false,
        message: 'Skill not found'
      });
    }
    
    await Skill.deleteOne({ id: req.params.id, userId: req.user.id });
    
    res.json({
      success: true,
      message: 'Skill deleted successfully'
    });
  } catch (error) {
    console.error('Delete skill error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Add practice session to skill
// @route   POST /api/skills/:id/practice
// @access  Private
const addPracticeSession = async (req, res) => {
  try {
    const { duration, notes } = req.body;
    
    if (!duration || duration <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid practice duration'
      });
    }
    
    const skill = await Skill.findOne({ 
      id: req.params.id, 
      userId: req.user.id 
    });
    
    if (!skill) {
      return res.status(404).json({
        success: false,
        message: 'Skill not found'
      });
    }
    
    if (!skill.isActive) {
      return res.status(400).json({
        success: false,
        message: 'Skill is not active'
      });
    }
    
    const oldLevel = skill.level;
    const result = skill.addPractice(duration, notes);
    await skill.save();
    
    const leveledUp = skill.level > oldLevel;
    
    // Award user XP for skill practice
    const userXP = Math.floor(duration / 10); // 1 XP per 10 minutes
    if (userXP > 0) {
      const user = await User.findOne({ id: req.user.id });
      if (user) {
        user.addXP(userXP);
        await user.save();
      }
    }
    
    res.json({
      success: true,
      message: leveledUp ? 
        `Practice recorded! Skill leveled up to ${skill.level}!` : 
        'Practice session recorded',
      data: {
        skill,
        practiceResult: result,
        leveledUp,
        userXPAwarded: userXP
      }
    });
  } catch (error) {
    console.error('Add practice session error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get skill practice history
// @route   GET /api/skills/:id/practice
// @access  Private
const getPracticeHistory = async (req, res) => {
  try {
    const { days = 30 } = req.query;
    
    const skill = await Skill.findOne({ 
      id: req.params.id, 
      userId: req.user.id 
    });
    
    if (!skill) {
      return res.status(404).json({
        success: false,
        message: 'Skill not found'
      });
    }
    
    const recentPractice = skill.getRecentPractice(parseInt(days));
    
    res.json({
      success: true,
      data: {
        skill: {
          id: skill.id,
          name: skill.name,
          level: skill.level,
          totalPracticeTime: skill.totalPracticeTime,
          practiceCount: skill.practiceCount,
          streakDays: skill.streakDays,
          bestStreak: skill.bestStreak
        },
        practiceHistory: recentPractice,
        summary: {
          totalSessions: recentPractice.length,
          totalTime: recentPractice.reduce((sum, session) => sum + session.duration, 0),
          averageTime: recentPractice.length > 0 ? 
            Math.round(recentPractice.reduce((sum, session) => sum + session.duration, 0) / recentPractice.length) : 0
        }
      }
    });
  } catch (error) {
    console.error('Get practice history error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get skills by category
// @route   GET /api/skills/category/:category
// @access  Private
const getSkillsByCategory = async (req, res) => {
  try {
    const { category } = req.params;
    
    const skills = await Skill.getByCategory(req.user.id, category);
    
    res.json({
      success: true,
      count: skills.length,
      data: skills
    });
  } catch (error) {
    console.error('Get skills by category error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get top skills
// @route   GET /api/skills/top
// @access  Private
const getTopSkills = async (req, res) => {
  try {
    const { limit = 5 } = req.query;
    
    const skills = await Skill.getTopSkills(req.user.id, parseInt(limit));
    
    res.json({
      success: true,
      count: skills.length,
      data: skills
    });
  } catch (error) {
    console.error('Get top skills error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get recently practiced skills
// @route   GET /api/skills/recent
// @access  Private
const getRecentlyPracticedSkills = async (req, res) => {
  try {
    const { limit = 5 } = req.query;
    
    const skills = await Skill.getRecentlyPracticed(req.user.id, parseInt(limit));
    
    res.json({
      success: true,
      count: skills.length,
      data: skills
    });
  } catch (error) {
    console.error('Get recently practiced skills error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get skill statistics
// @route   GET /api/skills/stats
// @access  Private
const getSkillStats = async (req, res) => {
  try {
    const userId = req.user.id;
    
    const [
      totalSkills,
      activeSkills,
      skillsByCategory,
      topSkills,
      totalPracticeTime,
      totalPracticeSessions
    ] = await Promise.all([
      Skill.countDocuments({ userId }),
      Skill.countDocuments({ userId, isActive: true }),
      Skill.aggregate([
        { $match: { userId } },
        { $group: { _id: '$category', count: { $sum: 1 } } }
      ]),
      Skill.find({ userId, isActive: true })
        .sort({ level: -1, totalXP: -1 })
        .limit(3)
        .select('name level totalXP category'),
      Skill.aggregate([
        { $match: { userId } },
        { $group: { _id: null, total: { $sum: '$totalPracticeTime' } } }
      ]),
      Skill.aggregate([
        { $match: { userId } },
        { $group: { _id: null, total: { $sum: '$practiceCount' } } }
      ])
    ]);
    
    const stats = {
      total: totalSkills,
      active: activeSkills,
      totalPracticeTime: totalPracticeTime[0]?.total || 0,
      totalPracticeSessions: totalPracticeSessions[0]?.total || 0,
      averagePracticeTime: totalPracticeSessions[0]?.total > 0 ? 
        Math.round((totalPracticeTime[0]?.total || 0) / totalPracticeSessions[0].total) : 0,
      byCategory: skillsByCategory.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      topSkills
    };
    
    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    console.error('Get skill stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

module.exports = {
  getSkills,
  getSkill,
  createSkill,
  updateSkill,
  deleteSkill,
  addPracticeSession,
  getPracticeHistory,
  getSkillsByCategory,
  getTopSkills,
  getRecentlyPracticedSkills,
  getSkillStats
};
