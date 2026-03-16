const Message = require('../models/Message');
const User = require('../models/User');

// @desc    Send message
// @route   POST /api/messages
// @access  Private
const sendMessage = async (req, res) => {
    try {
        const { receiverId, message, mediaUrl, mediaType } = req.body;

        // Check if receiver exists
        const receiver = await User.findById(receiverId);
        if (!receiver) {
            return res.status(404).json({ message: 'Receiver not found' });
        }

        // Create message
        const newMessage = await Message.create({
            senderId: req.user._id,
            receiverId,
            message: message || '',
            mediaUrl: mediaUrl || '',
            mediaType: mediaType || 'none',
            status: 'sent'
        });

        // Populate sender info
        await newMessage.populate('senderId', 'username email avatar');
        await newMessage.populate('receiverId', 'username email avatar');

        res.status(201).json(newMessage);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Get messages between two users
// @route   GET /api/messages/:userId
// @access  Private
const getMessages = async (req, res) => {
    try {
        const { userId } = req.params;

        // Get messages where current user is sender or receiver
        const messages = await Message.find({
            $or: [
                { senderId: req.user._id, receiverId: userId },
                { senderId: userId, receiverId: req.user._id }
            ]
        })
        .sort({ timestamp: 1 })
        .populate('senderId', 'username email avatar')
        .populate('receiverId', 'username email avatar');

        res.json(messages);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Update message status
// @route   PUT /api/messages/status
// @access  Private
const updateMessageStatus = async (req, res) => {
    try {
        const { messageId, status } = req.body;

        const message = await Message.findByIdAndUpdate(
            messageId,
            { status },
            { new: true }
        );

        if (!message) {
            return res.status(404).json({ message: 'Message not found' });
        }

        res.json(message);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Mark messages as read
// @route   PUT /api/messages/read/:senderId
// @access  Private
const markMessagesAsRead = async (req, res) => {
    try {
        const { senderId } = req.params;

        // Update all unread messages from sender to current user
        await Message.updateMany(
            {
                senderId,
                receiverId: req.user._id,
                status: { $ne: 'read' }
            },
            { status: 'read' }
        );

        res.json({ message: 'Messages marked as read' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Upload file
// @route   POST /api/messages/upload
// @access  Private
const uploadFile = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: 'No file uploaded' });
        }

        // Determine media type
        const mediaType = req.file.mimetype.startsWith('image/') ? 'image' : 'file';

        // Construct file URL
        const fileUrl = `/uploads/${req.file.filename}`;

        res.json({
            fileUrl,
            mediaType,
            fileName: req.file.originalname
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = {
    sendMessage,
    getMessages,
    updateMessageStatus,
    markMessagesAsRead,
    uploadFile
};