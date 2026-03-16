import React, { useState, useEffect } from 'react';
import { Container, Row, Col } from 'react-bootstrap';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import useSound from 'use-sound';
import ChatSidebar from '../components/Chat/ChatSidebar';
import ChatWindow from '../components/Chat/ChatWindow';
import AddFriendModal from '../components/AddFriendModal';
import { getFriends, getMessages, sendMessage, markMessagesAsRead } from '../services/api';
import socketService from '../services/socket';

// Notification sound URL
const notificationSound = '/notification.mp3';

const Dashboard = ({ user, onLogout }) => {
  const [friends, setFriends] = useState([]);
  const [selectedFriend, setSelectedFriend] = useState(null);
  const [messages, setMessages] = useState([]);
  const [showAddFriendModal, setShowAddFriendModal] = useState(false);
  const [typingStatus, setTypingStatus] = useState(false);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [onlineUsers, setOnlineUsers] = useState({});
  const navigate = useNavigate();

  // Load notification sound
  const [playNotification] = useSound(notificationSound, { volume: 0.5 });

  // Load friends function
  const loadFriends = async () => {
    try {
      const response = await getFriends();
      setFriends(response.data);
      
      // Initialize online status from response
      const onlineMap = {};
      response.data.forEach(friend => {
        onlineMap[friend._id] = friend.online || false;
      });
      setOnlineUsers(onlineMap);
    } catch (error) {
      console.error('Failed to load friends:', error);
    }
  };

  // Load messages function
  const loadMessages = async (friendId) => {
    try {
      const response = await getMessages(friendId);
      setMessages(response.data);
      
      // Mark messages as read
      await markMessagesAsRead(friendId);
      
      // Clear unread count for this friend
      setUnreadCounts(prev => {
        const newCounts = { ...prev };
        delete newCounts[friendId];
        return newCounts;
      });
      
      // Update message status via socket
      response.data.forEach(msg => {
        if (msg.receiverId?._id === user?._id && msg.status !== 'read') {
          socketService.emit('message_read', {
            messageId: msg._id,
            senderId: msg.senderId._id
          });
        }
      });
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  };

  // Request notification permission
  useEffect(() => {
    if (user && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, [user]);

  // Socket event handlers
  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    loadFriends();
    socketService.connect(user._id);

    // Handle new messages - FIXED VERSION
    socketService.on('private_message', (message) => {
      console.log('🔵 New message received:', message);
      console.log('🔵 Current selectedFriend:', selectedFriend);
      console.log('🔵 Current unreadCounts before:', unreadCounts);
      
      const senderName = message.senderId?.username || 'Someone';
      const isFromCurrentChat = selectedFriend && message.senderId._id === selectedFriend._id;

      console.log('🔵 Is from current chat?', isFromCurrentChat);

      // If message is from someone else and we're not in their chat
      if (!isFromCurrentChat) {
        // Increment unread count for this sender
        setUnreadCounts(prev => {
          const currentCount = prev[message.senderId._id] || 0;
          const newCount = currentCount + 1;
          console.log(`🔵 Incrementing unread count for ${senderName}: ${currentCount} -> ${newCount}`);
          
          const newUnreadCounts = {
            ...prev,
            [message.senderId._id]: newCount
          };
          console.log('🔵 New unreadCounts object:', newUnreadCounts);
          
          return newUnreadCounts;
        });

        // Update friend's hasUnread flag
        setFriends(prev => 
          prev.map(friend => 
            friend._id === message.senderId._id 
              ? { ...friend, hasUnread: true } 
              : friend
          )
        );

        // Play notification sound
        playNotification().catch(e => console.log('Sound play failed:', e));

        // Show browser notification
        if (Notification.permission === 'granted') {
          new Notification('New Message', {
            body: `${senderName}: ${message.message || '📎 Sent an attachment'}`,
            icon: '/vite.svg'
          });
        }

        // Show toast notification
        toast.custom((t) => (
          <div 
            className={`${t.visible ? 'animate__animated animate__fadeInRight' : ''} 
              max-w-md w-full bg-white shadow-lg rounded-lg pointer-events-auto 
              flex ring-1 ring-black ring-opacity-5 cursor-pointer`}
            style={{ borderLeft: '4px solid #25D366' }}
            onClick={() => {
              const friend = friends.find(f => f._id === message.senderId._id);
              if (friend) {
                setSelectedFriend(friend);
                loadMessages(friend._id);
              }
              toast.dismiss(t.id);
            }}
          >
            <div className="flex-1 w-0 p-3">
              <div className="flex items-start">
                <div className="flex-shrink-0 pt-0.5">
                  <div className="h-10 w-10 rounded-circle bg-primary d-flex align-items-center justify-content-center text-white">
                    {senderName.charAt(0).toUpperCase()}
                  </div>
                </div>
                <div className="ms-3 flex-1">
                  <p className="fw-bold mb-0">{senderName}</p>
                  <p className="mt-1 text-secondary">
                    {message.message || '📎 Sent an attachment'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ), {
          duration: 4000,
          position: 'top-right',
        });
      }

      // Update messages if in current chat
      if (selectedFriend && 
          (message.senderId._id === selectedFriend._id || 
           message.receiverId._id === selectedFriend._id)) {
        setMessages(prev => {
          const exists = prev.some(m => m._id === message._id);
          if (exists) return prev;
          return [...prev, message];
        });
        
        if (message.senderId._id === selectedFriend._id) {
          socketService.emit('message_read', {
            messageId: message._id,
            senderId: message.senderId._id
          });
        }
      }
    });

    // Handle message delivered
    socketService.on('message_delivered', ({ messageId, status }) => {
      setMessages(prev =>
        prev.map(msg =>
          msg._id === messageId ? { ...msg, status } : msg
        )
      );
    });

    // Handle message read
    socketService.on('message_read', ({ messageId, status }) => {
      setMessages(prev =>
        prev.map(msg =>
          msg._id === messageId ? { ...msg, status } : msg
        )
      );
    });

    // Handle typing
    socketService.on('typing', ({ senderId, isTyping }) => {
      if (selectedFriend && selectedFriend._id === senderId) {
        setTypingStatus(isTyping);
      }
    });

    // Handle user online
    socketService.on('user_online', (userId) => {
      setOnlineUsers(prev => ({ ...prev, [userId]: true }));
      setFriends(prev =>
        prev.map(friend =>
          friend._id === userId ? { ...friend, online: true } : friend
        )
      );
    });

    // Handle user offline
    socketService.on('user_offline', ({ userId, lastSeen }) => {
      setOnlineUsers(prev => ({ ...prev, [userId]: false }));
      setFriends(prev =>
        prev.map(friend =>
          friend._id === userId ? { ...friend, online: false, lastSeen } : friend
        )
      );
    });

    return () => {
      socketService.disconnect();
    };
  }, [user, navigate, selectedFriend]); // Removed unreadCounts from dependencies to avoid loops

  // Handle selecting a friend
  const handleSelectFriend = (friend) => {
    setSelectedFriend(friend);
    loadMessages(friend._id);
    // Clear unread count for this friend
    setUnreadCounts(prev => {
      const newCounts = { ...prev };
      delete newCounts[friend._id];
      return newCounts;
    });
  };

  // Handle sending message
  const handleSendMessage = async (messageData) => {
    try {
      socketService.emit('private_message', {
        ...messageData,
        senderId: user._id,
        timestamp: new Date()
      });

      const response = await sendMessage(messageData);
      setMessages(prev => [...prev, response.data]);
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  // Handle typing
  const handleTyping = (isTyping) => {
    if (selectedFriend) {
      socketService.emit('typing', {
        senderId: user._id,
        receiverId: selectedFriend._id,
        isTyping
      });
    }
  };

  // Handle friend added
  const handleFriendAdded = (newFriend) => {
    setFriends(prev => [...prev, newFriend]);
    toast.success(`${newFriend.username} added to friends!`, {
      icon: '👋',
      duration: 3000
    });
  };

  // Add a test button temporarily to debug
  const testUnreadCount = () => {
    if (friends.length > 0) {
      const firstFriend = friends[0];
      setUnreadCounts(prev => ({
        ...prev,
        [firstFriend._id]: (prev[firstFriend._id] || 0) + 1
      }));
      console.log('Test unread count incremented for:', firstFriend.username);
    }
  };

  return (
    <Container fluid className="p-0 vh-100">
      {/* Temporary test button - remove after debugging */}
      <div style={{ position: 'fixed', top: 10, right: 10, zIndex: 1000 }}>
        <button onClick={testUnreadCount} className="btn btn-sm btn-warning">
          Test Unread Count
        </button>
      </div>

      <Row className="g-0 h-100">
        <Col md={4} className="h-100">
          <ChatSidebar
            friends={friends}
            selectedFriend={selectedFriend}
            onSelectFriend={handleSelectFriend}
            onAddFriendClick={() => setShowAddFriendModal(true)}
            unreadCounts={unreadCounts}
            onlineUsers={onlineUsers}
          />
        </Col>
        <Col md={8} className="h-100">
          <ChatWindow
            selectedFriend={selectedFriend}
            messages={messages}
            onSendMessage={handleSendMessage}
            currentUser={user}
            onTyping={handleTyping}
            typingStatus={typingStatus}
          />
        </Col>
      </Row>

      <AddFriendModal
        show={showAddFriendModal}
        onHide={() => setShowAddFriendModal(false)}
        onFriendAdded={handleFriendAdded}
      />
    </Container>
  );
};

export default Dashboard;