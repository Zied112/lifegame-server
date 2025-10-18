const express = require('express');
const {
  getQuests,
  getQuest,
  createQuest,
  updateQuest,
  deleteQuest,
  updateQuestProgress,
  completeQuest,
  resetQuest,
  getQuestStats
} = require('../controllers/questController');
const { protect } = require('../middleware/auth');
const {
  validateCreateQuest,
  validateUpdateQuest,
  validateUpdateProgress,
  validateId
} = require('../middleware/validation');

const router = express.Router();

// All routes require authentication
router.use(protect);

router.route('/')
  .get(getQuests)
  .post(validateCreateQuest, createQuest);

router.get('/stats', getQuestStats);

router.route('/:id')
  .get(validateId, getQuest)
  .put(validateId, validateUpdateQuest, updateQuest)
  .delete(validateId, deleteQuest);

router.put('/:id/progress', validateId, validateUpdateProgress, updateQuestProgress);
router.post('/:id/complete', validateId, completeQuest);
router.post('/:id/reset', validateId, resetQuest);

module.exports = router;
