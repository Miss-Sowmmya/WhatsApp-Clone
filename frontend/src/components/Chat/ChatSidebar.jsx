import React from 'react';
import { ListGroup, Badge } from 'react-bootstrap';
import { FaUserPlus } from 'react-icons/fa';

const ChatSidebar = ({ friends, selectedFriend, onSelectFriend, onAddFriendClick, unreadCounts = {}, onlineUsers = {} }) => {
  
  // Log to see what's being received
  console.log('📱 ChatSidebar received unreadCounts:', unreadCounts);
  console.log('📱 ChatSidebar received friends:', friends);

  return (
    <div className="h-100 bg-white" style={{ borderRight: '1px solid #ddd' }}>
      <div className="p-3 bg-light d-flex justify-content-between align-items-center">
        <h5 className="mb-0">Chats</h5>
        <FaUserPlus
          size={20}
          className="text-primary cursor-pointer"
          style={{ cursor: 'pointer' }}
          onClick={onAddFriendClick}
        />
      </div>
      
      <ListGroup variant="flush" style={{ height: 'calc(100% - 70px)', overflowY: 'auto' }}>
        {friends.length === 0 ? (
          <div className="text-center p-4">
            <p className="text-muted mb-3">No chats yet</p>
            <button className="btn btn-primary" onClick={onAddFriendClick}>
              Add Friend
            </button>
          </div>
        ) : (
          friends.map((friend) => {
            const unreadCount = unreadCounts[friend._id] || 0;
            
            // Log each friend's unread count
            console.log(`📱 Friend ${friend.username} (${friend._id}) has unread count:`, unreadCount);
            
            return (
              <ListGroup.Item
                key={friend._id}
                action
                active={selectedFriend?._id === friend._id}
                onClick={() => onSelectFriend(friend)}
                className="d-flex align-items-center gap-3 p-3"
                style={{
                  backgroundColor: selectedFriend?._id === friend._id ? '#e7f3ff' : 'white',
                  borderLeft: selectedFriend?._id === friend._id ? '3px solid #0d6efd' : 'none'
                }}
              >
                <div className="position-relative">
                  <div
                    className="bg-secondary rounded-circle d-flex align-items-center justify-content-center text-white fw-bold"
                    style={{ width: '50px', height: '50px', fontSize: '20px' }}
                  >
                    {friend.username?.charAt(0).toUpperCase() || '?'}
                  </div>
                  {/* Online/Offline Indicator */}
                  <span 
                    className={`position-absolute bottom-0 end-0 p-1 border border-light rounded-circle ${
                      onlineUsers[friend._id] ? 'bg-success' : 'bg-secondary'
                    }`}
                    style={{ 
                      width: '12px', 
                      height: '12px',
                      boxShadow: '0 0 0 1px white'
                    }}
                  />
                </div>
                
                <div className="flex-grow-1">
                  <div className="d-flex justify-content-between align-items-center">
                    <strong className="text-truncate" style={{ maxWidth: '120px' }}>
                      {friend.username}
                    </strong>
                    <div className="d-flex align-items-center gap-2">
                      {/* Unread Count Badge - WITH VISUAL DEBUG */}
                      {unreadCount > 0 ? (
                        <Badge 
                          bg="primary" 
                          pill 
                          className="px-2 py-1"
                          style={{ 
                            fontSize: '12px',
                            minWidth: '24px',
                            textAlign: 'center',
                            backgroundColor: '#0d6efd !important'
                          }}
                        >
                          {unreadCount}
                        </Badge>
                      ) : (
                        // Show a small gray dot for debugging when count is 0
                        <span style={{ width: '20px', height: '20px', display: 'inline-block' }}></span>
                      )}
                      <small className="text-muted" style={{ fontSize: '11px' }}>
                        {friend.lastSeen && !onlineUsers[friend._id] && 
                          new Date(friend.lastSeen).toLocaleTimeString([], { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })
                        }
                      </small>
                    </div>
                  </div>
                  <small className="text-muted d-block" style={{ fontSize: '12px' }}>
                    {onlineUsers[friend._id] ? (
                      <span className="text-success">● Online</span>
                    ) : (
                      friend.lastSeen ? (
                        <span className="text-secondary">
                          Last seen {new Date(friend.lastSeen).toLocaleTimeString([], { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </span>
                      ) : (
                        <span className="text-secondary">Offline</span>
                      )
                    )}
                  </small>
                </div>
              </ListGroup.Item>
            );
          })
        )}
      </ListGroup>
    </div>
  );
};

export default ChatSidebar;