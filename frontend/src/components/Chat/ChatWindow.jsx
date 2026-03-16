import React, { useState, useRef, useEffect } from 'react';
import { Form, Button } from 'react-bootstrap';
import { FaPaperclip, FaSmile, FaPaperPlane } from 'react-icons/fa';
import MessageBubble from '../MessageBubble';
import { uploadFile } from '../../services/api';

const ChatWindow = ({ selectedFriend, messages, onSendMessage, currentUser, onTyping, typingStatus }) => {
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState(null);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (newMessage.trim()) {
      onSendMessage({
        receiverId: selectedFriend._id,
        message: newMessage,
        mediaUrl: '',
        mediaType: 'none'
      });
      setNewMessage('');
    }
  };

  const handleTyping = () => {
    if (!isTyping) {
      setIsTyping(true);
      onTyping(true);
    }

    if (typingTimeout) {
      clearTimeout(typingTimeout);
    }

    setTypingTimeout(
      setTimeout(() => {
        setIsTyping(false);
        onTyping(false);
      }, 1000)
    );
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await uploadFile(formData);
      onSendMessage({
        receiverId: selectedFriend._id,
        message: '',
        mediaUrl: response.data.fileUrl,
        mediaType: response.data.mediaType
      });
    } catch (error) {
      console.error('File upload failed:', error);
    }
  };

  if (!selectedFriend) {
    return (
      <div className="h-100 d-flex align-items-center justify-content-center bg-light">
        <div className="text-center">
          <h4 className="text-muted">Select a chat to start messaging</h4>
        </div>
      </div>
    );
  }

  return (
    <div className="h-100 d-flex flex-column bg-light">
      {/* Chat Header */}
      <div className="p-3 bg-white d-flex align-items-center gap-3 shadow-sm">
        <div className="position-relative">
          <div
            className="bg-secondary rounded-circle d-flex align-items-center justify-content-center"
            style={{ width: '40px', height: '40px' }}
          >
            {selectedFriend.username.charAt(0).toUpperCase()}
          </div>
          <div className="position-absolute bottom-0 end-0">
            {selectedFriend.online ? (
              <span className="bg-success rounded-circle" style={{ width: '10px', height: '10px', display: 'block' }} />
            ) : (
              <span className="bg-secondary rounded-circle" style={{ width: '10px', height: '10px', display: 'block' }} />
            )}
          </div>
        </div>
        <div>
          <h6 className="mb-0">{selectedFriend.username}</h6>
          <small className="text-muted">
            {selectedFriend.online ? 'Online' : 'Offline'}
          </small>
        </div>
      </div>

      {/* Typing Indicator - MOVED INSIDE THE COMPONENT */}
      {typingStatus && (
        <div className="px-3 py-1 bg-light">
          <small className="text-muted fst-italic">
            {selectedFriend?.username} is typing...
          </small>
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-grow-1 p-3" style={{ overflowY: 'auto' }}>
        {messages.map((msg, index) => (
          <MessageBubble
            key={msg._id || index}
            message={msg}
            isOwn={msg.senderId?._id === currentUser?._id}
          />
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div className="p-3 bg-white">
        <Form onSubmit={handleSendMessage}>
          <div className="d-flex gap-2">
            <Button
              variant="link"
              className="text-secondary"
              onClick={() => fileInputRef.current.click()}
            >
              <FaPaperclip size={20} />
            </Button>
            <input
              type="file"
              ref={fileInputRef}
              style={{ display: 'none' }}
              onChange={handleFileUpload}
            />
            <Form.Control
              type="text"
              placeholder="Type a message"
              value={newMessage}
              onChange={(e) => {
                setNewMessage(e.target.value);
                handleTyping();
              }}
            />
            <Button variant="link" className="text-secondary">
              <FaSmile size={20} />
            </Button>
            <Button variant="primary" type="submit" disabled={!newMessage.trim()}>
              <FaPaperPlane size={20} />
            </Button>
          </div>
        </Form>
      </div>
    </div>
  );
};

export default ChatWindow;