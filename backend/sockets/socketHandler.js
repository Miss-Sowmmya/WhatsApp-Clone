const Message = require('../models/Message');
const User = require('../models/User');

const onlineUsers = new Map();

const socketHandler = (io) => {
    io.on('connection', (socket) => {
        console.log('New client connected:', socket.id);

        // Handle user authentication
        socket.on('authenticate', async (userId) => {
            try {
                // Store user connection
                onlineUsers.set(userId, socket.id);
                
                // Update user status to online
                await User.findByIdAndUpdate(userId, { 
                    online: true,
                    lastSeen: new Date()
                });

                // Join user to their personal room
                socket.join(`user_${userId}`);

                // Notify friends that user is online
                const user = await User.findById(userId).populate('friends', '_id');
                if (user && user.friends) {
                    user.friends.forEach(friend => {
                        const friendSocketId = onlineUsers.get(friend._id.toString());
                        if (friendSocketId) {
                            io.to(friendSocketId).emit('user_online', userId);
                        }
                    });
                }

                console.log(`User ${userId} authenticated with socket ${socket.id}`);
            } catch (error) {
                console.error('Authentication error:', error);
            }
        });

        // Handle private messages
        socket.on('private_message', async (data) => {
            try {
                const { senderId, receiverId, message, mediaUrl, mediaType } = data;

                // Save message to database
                const newMessage = await Message.create({
                    senderId,
                    receiverId,
                    message: message || '',
                    mediaUrl: mediaUrl || '',
                    mediaType: mediaType || 'none',
                    status: 'sent'
                });

                // Populate user info
                await newMessage.populate('senderId', 'username email avatar');
                await newMessage.populate('receiverId', 'username email avatar');

                // Get receiver's socket ID
                const receiverSocketId = onlineUsers.get(receiverId);
                
                // If receiver is online, deliver message
                if (receiverSocketId) {
                    io.to(receiverSocketId).emit('private_message', newMessage);
                    
                    // Update message status to delivered
                    newMessage.status = 'delivered';
                    await newMessage.save();
                    
                    // Notify sender that message was delivered
                    socket.emit('message_delivered', { 
                        messageId: newMessage._id,
                        status: 'delivered'
                    });
                }

                // Send message to sender's own room (for multiple devices)
                socket.emit('private_message', newMessage);
                
            } catch (error) {
                console.error('Message error:', error);
                socket.emit('message_error', { error: 'Failed to send message' });
            }
        });

        // Handle typing indicator
        socket.on('typing', (data) => {
            const { senderId, receiverId, isTyping } = data;
            const receiverSocketId = onlineUsers.get(receiverId);
            
            if (receiverSocketId) {
                io.to(receiverSocketId).emit('typing', {
                    senderId,
                    isTyping
                });
            }
        });

        // Handle message read receipt
        socket.on('message_read', async (data) => {
            try {
                const { messageId, senderId } = data;
                
                // Update message status in database
                await Message.findByIdAndUpdate(messageId, { status: 'read' });
                
                // Notify sender that message was read
                const senderSocketId = onlineUsers.get(senderId);
                if (senderSocketId) {
                    io.to(senderSocketId).emit('message_read', {
                        messageId,
                        status: 'read'
                    });
                }
            } catch (error) {
                console.error('Read receipt error:', error);
            }
        });

        // Handle disconnection
        socket.on('disconnect', async () => {
            try {
                // Find user by socket ID
                let disconnectedUserId = null;
                for (let [userId, socketId] of onlineUsers.entries()) {
                    if (socketId === socket.id) {
                        disconnectedUserId = userId;
                        onlineUsers.delete(userId);
                        break;
                    }
                }

                if (disconnectedUserId) {
                    // Update user status to offline
                    await User.findByIdAndUpdate(disconnectedUserId, { 
                        online: false,
                        lastSeen: new Date()
                    });

                    // Notify friends that user is offline
                    const user = await User.findById(disconnectedUserId).populate('friends', '_id');
                    if (user && user.friends) {
                        user.friends.forEach(friend => {
                            const friendSocketId = onlineUsers.get(friend._id.toString());
                            if (friendSocketId) {
                                io.to(friendSocketId).emit('user_offline', {
                                    userId: disconnectedUserId,
                                    lastSeen: new Date()
                                });
                            }
                        });
                    }
                }

                console.log('Client disconnected:', socket.id);
            } catch (error) {
                console.error('Disconnect error:', error);
            }
        });
    });
};

module.exports = socketHandler;