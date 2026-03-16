import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

// TEMPORARY - for testing only
const api = axios.create({
  baseURL: 'http://localhost:5001/api', // Hardcoded
  headers: {
    'Content-Type': 'application/json',
  },
});
// Add request interceptor for logging
api.interceptors.request.use(
  (config) => {
    console.log('Making request to:', config.url);
    console.log('Request data:', config.data);
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor for logging
api.interceptors.response.use(
  (response) => {
    console.log('Response received:', response.data);
    return response;
  },
  (error) => {
    console.error('Response error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

// Add token to requests if it exists
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Auth APIs
export const register = (userData) => api.post('/auth/register', userData);
export const login = (credentials) => api.post('/auth/login', credentials);
export const getCurrentUser = () => api.get('/auth/me');

// User APIs
export const searchUsers = (username) => api.get(`/users/search?username=${username}`);
export const addFriend = (friendUsername) => api.post('/users/add-friend', { friendUsername });
export const getFriends = () => api.get('/users/friends');

// Message APIs
export const getMessages = (userId) => api.get(`/messages/${userId}`);
export const sendMessage = (messageData) => api.post('/messages', messageData);
export const uploadFile = (formData) => api.post('/messages/upload', formData, {
  headers: { 'Content-Type': 'multipart/form-data' }
});
export const markMessagesAsRead = (senderId) => api.put(`/messages/read/${senderId}`);

export default api;