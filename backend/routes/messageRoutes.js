const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const {
    sendMessage,
    getMessages,
    updateMessageStatus,
    markMessagesAsRead,
    uploadFile
} = require('../controllers/messageController');

router.use(protect); // All routes below require authentication

router.post('/', sendMessage);
router.get('/:userId', getMessages);
router.put('/status', updateMessageStatus);
router.put('/read/:senderId', markMessagesAsRead);
router.post('/upload', upload.single('file'), uploadFile);

module.exports = router;