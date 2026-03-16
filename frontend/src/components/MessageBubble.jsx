import React from 'react';
import { FaCheck, FaCheckDouble } from 'react-icons/fa';

const MessageBubble = ({ message, isOwn }) => {
  const getStatusIcon = () => {
    switch (message.status) {
      case 'sent':
        return <FaCheck className="text-muted" size={12} />;
      case 'delivered':
        return <FaCheckDouble className="text-muted" size={12} />;
      case 'read':
        return <FaCheckDouble className="text-primary" size={12} />;
      default:
        return null;
    }
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className={`d-flex ${isOwn ? 'justify-content-end' : 'justify-content-start'} mb-3`}>
      <div
        className={`p-3 rounded-3 position-relative`}
        style={{
          maxWidth: '65%',
          backgroundColor: isOwn ? '#dcf8c6' : 'white',
          boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
        }}
      >
        {message.mediaUrl && (
          <div className="mb-2">
            {message.mediaType === 'image' ? (
              <img
                src={`http://localhost:5000${message.mediaUrl}`}
                alt="attachment"
                className="img-fluid rounded"
                style={{ maxHeight: '200px', cursor: 'pointer' }}
                onClick={() => window.open(`http://localhost:5000${message.mediaUrl}`, '_blank')}
              />
            ) : (
              <a
                href={`http://localhost:5000${message.mediaUrl}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-decoration-none"
              >
                📎 {message.mediaUrl.split('/').pop()}
              </a>
            )}
          </div>
        )}
        
        {message.message && (
          <div style={{ wordWrap: 'break-word' }}>{message.message}</div>
        )}
        
        <div className="d-flex justify-content-end align-items-center gap-1 mt-1">
          <small className="text-muted" style={{ fontSize: '0.7rem' }}>
            {formatTime(message.timestamp)}
          </small>
          {isOwn && <span className="ms-1">{getStatusIcon()}</span>}
        </div>
      </div>
    </div>
  );
};

export default MessageBubble;