import React, { useState } from 'react';
import { Modal, Form, Button, Alert } from 'react-bootstrap';
import { searchUsers, addFriend } from '../services/api';

const AddFriendModal = ({ show, onHide, onFriendAdded }) => {
  const [username, setUsername] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (!username.trim()) return;
    
    setError('');
    setLoading(true);
    
    try {
      const response = await searchUsers(username);
      setSearchResults(response.data);
      if (response.data.length === 0) {
        setError('No users found');
      }
    } catch (err) {
      setError('Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleAddFriend = async (friendUsername) => {
    try {
      const response = await addFriend(friendUsername);
      onFriendAdded(response.data.friend);
      onHide();
      setUsername('');
      setSearchResults([]);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add friend');
    }
  };

  return (
    <Modal show={show} onHide={onHide} centered>
      <Modal.Header closeButton>
        <Modal.Title>Add Friend</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{error}</Alert>}
        
        <Form.Group className="mb-3">
          <Form.Label>Username</Form.Label>
          <div className="d-flex gap-2">
            <Form.Control
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter username"
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
            />
            <Button onClick={handleSearch} disabled={loading}>
              {loading ? 'Searching...' : 'Search'}
            </Button>
          </div>
        </Form.Group>

        {searchResults.length > 0 && (
          <div className="mt-3">
            <h6>Search Results:</h6>
            {searchResults.map((user) => (
              <div key={user._id} className="d-flex justify-content-between align-items-center mb-2 p-2 border rounded">
                <div>
                  <strong>{user.username}</strong>
                  <br />
                  <small className="text-muted">{user.email}</small>
                </div>
                <Button size="sm" onClick={() => handleAddFriend(user.username)}>
                  Add
                </Button>
              </div>
            ))}
          </div>
        )}
      </Modal.Body>
    </Modal>
  );
};

export default AddFriendModal;