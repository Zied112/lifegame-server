const express = require('express');
const {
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
} = require('../controllers/skillController');
const { protect } = require('../middleware/auth');
const {
  validateCreateSkill,
  validateUpdateSkill,
  validatePracticeSession,
  validateId,
  validateCategory
} = require('../middleware/validation');

const router = express.Router();

// All routes require authentication
router.use(protect);

router.route('/')
  .get(getSkills)
  .post(validateCreateSkill, createSkill);

router.get('/stats', getSkillStats);
router.get('/top', getTopSkills);
router.get('/recent', getRecentlyPracticedSkills);
router.get('/category/:category', validateCategory, getSkillsByCategory);

router.route('/:id')
  .get(validateId, getSkill)
  .put(validateId, validateUpdateSkill, updateSkill)
  .delete(validateId, deleteSkill);

router.route('/:id/practice')
  .get(validateId, getPracticeHistory)
  .post(validateId, validatePracticeSession, addPracticeSession);

module.exports = router;
