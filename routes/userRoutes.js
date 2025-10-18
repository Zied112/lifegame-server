const express = require('express');
const {
  getUserProfile,
  updateUserProfile,
  addXP,
  addGold,
  spendGold,
  updateHealth,
  updateMana,
  getDefaultUser,
  getUserStats
} = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const {
  validateUserUpdate,
  validateAddXP,
  validateAddGold,
  validateSpendGold,
  validateUpdateHealth,
  validateUpdateMana
} = require('../middleware/validation');

const router = express.Router();

// Public route to get default user with token (auto-login)
router.get('/default', getDefaultUser);

// Protected routes (require authentication)
router.use(protect);

router.route('/profile')
  .get(getUserProfile)
  .put(validateUserUpdate, updateUserProfile);

router.post('/add-xp', validateAddXP, addXP);
router.post('/add-gold', validateAddGold, addGold);
router.post('/spend-gold', validateSpendGold, spendGold);

router.put('/health', validateUpdateHealth, updateHealth);
router.put('/mana', validateUpdateMana, updateMana);

router.get('/stats', getUserStats);

module.exports = router;
