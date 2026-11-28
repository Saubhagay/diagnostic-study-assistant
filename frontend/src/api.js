const API_BASE = '/api';

export function getAuthToken() {
  return localStorage.getItem('gapfinder_token') || 'user_1';
}

export function setAuthToken(token) {
  localStorage.setItem('gapfinder_token', token);
}

export function removeAuthToken() {
  localStorage.removeItem('gapfinder_token');
  localStorage.removeItem('gapfinder_user');
}

export function getSavedUser() {
  const raw = localStorage.getItem('gapfinder_user');
  if (raw) {
    try {
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }
  return null;
}

export function setSavedUser(user) {
  localStorage.setItem('gapfinder_user', JSON.stringify(user));
}

async function apiRequest(endpoint, options = {}) {
  const token = getAuthToken();
  const headers = {
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let errorMsg = 'An error occurred';
    try {
      const errData = await response.json();
      errorMsg = errData.detail || errData.message || errorMsg;
    } catch (e) {
      errorMsg = response.statusText;
    }
    throw new Error(errorMsg);
  }

  return response.json();
}

export const api = {
  // Auth
  login: async (email, password) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAuthToken(data.token);
    setSavedUser(data);
    return data;
  },
  getMe: () => apiRequest('/auth/me'),
  updateProfile: (profile) =>
    apiRequest('/auth/profile', {
      method: 'POST',
      body: JSON.stringify(profile),
    }),

  // Documents
  getDocuments: () => apiRequest('/documents'),
  uploadDocument: (formData) =>
    apiRequest('/documents/upload', {
      method: 'POST',
      body: formData,
    }),

  // Topics
  getTopics: () => apiRequest('/topics'),

  // Diagnostic Quiz
  generateQuiz: (topicId) => apiRequest(`/quiz/generate/${topicId}`),
  submitQuiz: (topicId, answers) =>
    apiRequest('/quiz/submit', {
      method: 'POST',
      body: JSON.stringify({ topic_id: topicId, answers }),
    }),

  // Gap Report
  getGapReport: () => apiRequest('/gap-report'),

  // Revision Plan
  getRevisionPlan: () => apiRequest('/revision-plan'),
  generateRevisionPlan: (days, hours) =>
    apiRequest('/revision-plan/generate', {
      method: 'POST',
      body: JSON.stringify({ days_remaining: days, hours_per_day: hours }),
    }),

  // Tutor Chat
  explainTopic: (topicId, query) =>
    apiRequest('/chat/explain', {
      method: 'POST',
      body: JSON.stringify({ topic_id: topicId, query }),
    }),

  // Dashboard Progress
  getProgress: () => apiRequest('/dashboard/progress'),
};
