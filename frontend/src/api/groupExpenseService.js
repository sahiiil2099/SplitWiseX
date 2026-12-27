import api from './axios';

export const groupExpenseService = {
  list: (groupId, params) =>
    api.get(`/groups/${groupId}/expenses`, { params }).then((r) => r.data),
  create: (groupId, data) =>
    api.post(`/groups/${groupId}/expenses`, data).then((r) => r.data),
  getOne: (groupId, expenseId) =>
    api.get(`/groups/${groupId}/expenses/${expenseId}`).then((r) => r.data),
  remove: (groupId, expenseId) => api.delete(`/groups/${groupId}/expenses/${expenseId}`),
};
