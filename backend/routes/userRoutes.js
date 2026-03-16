const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const {
    searchUsers,
    addFriend,
    getFriends
} = require('../controllers/userController');

router.use(protect); // All routes below require authentication

router.get('/search', searchUsers);
router.post('/add-friend', addFriend);
router.get('/friends', getFriends);

module.exports = router;