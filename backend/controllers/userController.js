const User = require('../models/User');

// @desc    Search users by username
// @route   GET /api/users/search
// @access  Private
const searchUsers = async (req, res) => {
    try {
        const { username } = req.query;
        
        if (!username) {
            return res.status(400).json({ message: 'Username is required' });
        }

        // Search for users excluding current user
        const users = await User.find({
            username: { $regex: username, $options: 'i' },
            _id: { $ne: req.user._id }
        }).select('username email online lastSeen');

        res.json(users);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Add friend
// @route   POST /api/users/add-friend
// @access  Private
const addFriend = async (req, res) => {
    try {
        const { friendUsername } = req.body;

        // Find friend by username
        const friend = await User.findOne({ username: friendUsername });
        
        if (!friend) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Check if trying to add self
        if (friend._id.toString() === req.user._id.toString()) {
            return res.status(400).json({ message: 'Cannot add yourself as friend' });
        }

        // Check if already friends
        if (req.user.friends.includes(friend._id)) {
            return res.status(400).json({ message: 'Already friends with this user' });
        }

        // Add to current user's friends
        req.user.friends.push(friend._id);
        await req.user.save();

        // Add current user to friend's friends (optional - for two-way friendship)
        friend.friends.push(req.user._id);
        await friend.save();

        res.json({ 
            message: 'Friend added successfully',
            friend: {
                _id: friend._id,
                username: friend.username,
                email: friend.email,
                online: friend.online,
                lastSeen: friend.lastSeen
            }
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Get user's friends
// @route   GET /api/users/friends
// @access  Private
const getFriends = async (req, res) => {
    try {
        const user = await User.findById(req.user._id)
            .populate('friends', 'username email online lastSeen avatar');
        
        res.json(user.friends);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = {
    searchUsers,
    addFriend,
    getFriends
};