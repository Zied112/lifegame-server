const express = require('express');
const {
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
} = require('../controllers/rewardController');
const { protect } = require('../middleware/auth');
const {
  validateCreateReward,
  validateUpdateReward,
  validateId
} = require('../middleware/validation');

const router = express.Router();

// All routes require authentication
router.use(protect);

router.route('/')
  .get(getRewards)
  .post(validateCreateReward, createReward);

router.get('/stats', getRewardStats);
router.get('/system', getSystemRewards);
router.get('/user', getUserRewards);
router.get('/purchased', getPurchasedRewards);

// Admin/Development route to initialize system rewards
router.post('/init-system', initializeSystemRewards);

router.route('/:id')
  .get(validateId, getReward)
  .put(validateId, validateUpdateReward, updateReward)
  .delete(validateId, deleteReward);

router.post('/:id/purchase', validateId, purchaseReward);
router.post('/:id/apply', validateId, applyReward);

module.exports = router;
