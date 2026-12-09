const API_BASE = '/api';

export const api = {
  // Topics
  refreshTopics: async () => {
    const res = await fetch(`${API_BASE}/topics/refresh`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to refresh topics');
    return res.json();
  },

  getTopics: async (kind?: string) => {
    const url = kind ? `${API_BASE}/topics?kind=${kind}` : `${API_BASE}/topics`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch topics');
    return res.json();
  },

  getTopic: async (id: string) => {
    const res = await fetch(`${API_BASE}/topics/${id}`);
    if (!res.ok) throw new Error('Failed to fetch topic');
    return res.json();
  },

  generateQuizzes: async (topicId: string, options: { useLlm?: boolean; simulateFailure?: string } = {}) => {
    const res = await fetch(`${API_BASE}/topics/${topicId}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options),
    });
    if (!res.ok) throw new Error('Failed to generate quizzes');
    return res.json();
  },

  // Jobs
  getJob: async (jobId: string) => {
    const res = await fetch(`${API_BASE}/jobs/${jobId}`);
    if (!res.ok) throw new Error('Failed to fetch job');
    return res.json();
  },

  retryJob: async (jobId: string) => {
    const res = await fetch(`${API_BASE}/jobs/${jobId}/retry`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to retry job');
    return res.json();
  },
};
