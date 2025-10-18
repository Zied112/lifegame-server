const { body, param, query } = require('express-validator');

// User validation
const validateUserUpdate = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Name must be between 1 and 100 characters'),
  body('email')
    .optional()
    .isEmail()
    .normalizeEmail()
    .withMessage('Must be a valid email'),
  body('avatarUrl')
    .optional()
    .custom((value) => {
      // Allow URLs or asset paths
      if (!value) return true;
      return value.startsWith('http') || value.startsWith('assets/') || value.startsWith('/');
    })
    .withMessage('Avatar URL must be a valid URL or asset path')
];

const validateAddXP = [
  body('xp')
    .isInt({ min: 1, max: 10000 })
    .withMessage('XP must be between 1 and 10000')
];

const validateAddGold = [
  body('gold')
    .isInt({ min: 1, max: 100000 })
    .withMessage('Gold must be between 1 and 100000')
];

const validateSpendGold = [
  body('gold')
    .isInt({ min: 1, max: 100000 })
    .withMessage('Gold must be between 1 and 100000')
];

const validateUpdateHealth = [
  body('health')
    .isInt({ min: 0, max: 100 })
    .withMessage('Health must be between 0 and 100')
];

const validateUpdateMana = [
  body('mana')
    .isInt({ min: 0, max: 100 })
    .withMessage('Mana must be between 0 and 100')
];

// Quest validation
const validateCreateQuest = [
  body('title')
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Title must be between 1 and 200 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description must be less than 1000 characters'),
  body('category')
    .isIn(['fitness', 'learning', 'productivity', 'social', 'creativity', 'health', 'finance', 'personal'])
    .withMessage('Invalid category'),
  body('difficulty')
    .optional()
    .isIn(['easy', 'medium', 'hard', 'epic'])
    .withMessage('Invalid difficulty'),
  body('frequency')
    .optional()
    .isIn(['daily', 'weekly', 'monthly', 'once'])
    .withMessage('Invalid frequency'),
  body('targetProgress')
    .optional()
    .isInt({ min: 1, max: 1000 })
    .withMessage('Target progress must be between 1 and 1000'),
  body('xpReward')
    .isInt({ min: 1, max: 1000 })
    .withMessage('XP reward must be between 1 and 1000'),
  body('goldReward')
    .isInt({ min: 0, max: 1000 })
    .withMessage('Gold reward must be between 0 and 1000'),
  body('type')
    .optional()
    .isIn(['daily', 'weekly', 'oneTime', 'recurring'])
    .withMessage('Invalid type'),
  body('status')
    .optional()
    .isIn(['active', 'completed', 'paused', 'failed'])
    .withMessage('Invalid status'),
  body('healthCost')
    .optional()
    .isInt({ min: 0, max: 100 })
    .withMessage('Health cost must be between 0 and 100'),
  body('manaCost')
    .optional()
    .isInt({ min: 0, max: 100 })
    .withMessage('Mana cost must be between 0 and 100'),
  body('dueDate')
    .optional({ nullable: true })
    .custom((value) => {
      if (value === null || value === undefined) return true;
      return new Date(value).toString() !== 'Invalid Date';
    })
    .withMessage('Due date must be a valid date or null'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array'),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes must be less than 500 characters')
];

const validateUpdateQuest = validateCreateQuest.map(validation => {
  // Make all fields optional for updates
  if (validation.builder && validation.builder.fields) {
    return validation.optional();
  }
  return validation;
});

const validateUpdateProgress = [
  body('progress')
    .isInt({ min: 0, max: 1000 })
    .withMessage('Progress must be between 0 and 1000')
];

// Skill validation
const validateCreateSkill = [
  body('name')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Name must be between 1 and 100 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description must be less than 500 characters'),
  body('category')
    .isIn(['technical', 'creative', 'fitness', 'social', 'intellectual', 'practical', 'emotional', 'spiritual'])
    .withMessage('Invalid category'),
  body('color')
    .optional()
    .matches(/^#[0-9A-F]{6}$/i)
    .withMessage('Color must be a valid hex color'),
  body('icon')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Icon must be between 1 and 50 characters'),
  body('tags')
    .optional()
    .isArray()
    .withMessage('Tags must be an array')
];

const validateUpdateSkill = validateCreateSkill.map(validation => {
  // Make all fields optional for updates
  if (validation.builder && validation.builder.fields) {
    return validation.optional();
  }
  return validation;
});

const validatePracticeSession = [
  body('duration')
    .isInt({ min: 1, max: 1440 }) // Max 24 hours in minutes
    .withMessage('Duration must be between 1 and 1440 minutes'),
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes must be less than 500 characters')
];

// Reward validation
const validateCreateReward = [
  body('name')
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Name must be between 1 and 100 characters'),
  body('description')
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('Description must be between 1 and 500 characters'),
  body('type')
    .isIn(['cosmetic', 'powerUp', 'unlock', 'currency', 'experience', 'special'])
    .withMessage('Invalid type'),
  body('rarity')
    .optional()
    .isIn(['common', 'uncommon', 'rare', 'epic', 'legendary'])
    .withMessage('Invalid rarity'),
  body('cost')
    .isInt({ min: 0, max: 100000 })
    .withMessage('Cost must be between 0 and 100000'),
  body('iconPath')
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage('Icon path must be between 1 and 200 characters'),
  body('effects')
    .optional()
    .isObject()
    .withMessage('Effects must be an object'),
  body('requirements')
    .optional()
    .isArray()
    .withMessage('Requirements must be an array')
];

const validateUpdateReward = validateCreateReward.map(validation => {
  // Make all fields optional for updates
  if (validation.builder && validation.builder.fields) {
    return validation.optional();
  }
  return validation;
});

// Parameter validation
const validateId = [
  param('id')
    .trim()
    .isLength({ min: 1 })
    .withMessage('ID is required')
];

const validateCategory = [
  param('category')
    .trim()
    .isLength({ min: 1 })
    .withMessage('Category is required')
];

// Query validation
const validatePaginationQuery = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100')
];

const validateStatsQuery = [
  query('days')
    .optional()
    .isInt({ min: 1, max: 365 })
    .withMessage('Days must be between 1 and 365')
];

module.exports = {
  // User validation
  validateUserUpdate,
  validateAddXP,
  validateAddGold,
  validateSpendGold,
  validateUpdateHealth,
  validateUpdateMana,
  
  // Quest validation
  validateCreateQuest,
  validateUpdateQuest,
  validateUpdateProgress,
  
  // Skill validation
  validateCreateSkill,
  validateUpdateSkill,
  validatePracticeSession,
  
  // Reward validation
  validateCreateReward,
  validateUpdateReward,
  
  // Parameter validation
  validateId,
  validateCategory,
  
  // Query validation
  validatePaginationQuery,
  validateStatsQuery
};
