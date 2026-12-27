import api from './axios';

export const settlementService = {
  getBalances: (groupId) => api.get(`/groups/${groupId}/settlements/balances`).then((r) => r.data),
  getSuggestions: (groupId) =>
    api.get(`/groups/${groupId}/settlements/suggestions`).then((r) => r.data),
  list: (groupId, params) =>
    api.get(`/groups/${groupId}/settlements`, { params }).then((r) => r.data),
  create: (groupId, data) =>
    api.post(`/groups/${groupId}/settlements`, data).then((r) => r.data),
};
