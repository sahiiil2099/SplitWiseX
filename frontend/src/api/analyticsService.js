import api from './axios';

export const analyticsService = {
  monthly: (params) => api.get('/analytics/monthly', { params }).then((r) => r.data),
  summary: () => api.get('/analytics/summary').then((r) => r.data),
};
