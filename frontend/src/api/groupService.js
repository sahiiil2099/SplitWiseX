import api from './axios';

export const groupService = {
  list: (params) => api.get('/groups', { params }).then((r) => r.data),
  create: (data) => api.post('/groups', data).then((r) => r.data),
  getOne: (groupId) => api.get(`/groups/${groupId}`).then((r) => r.data),
  remove: (groupId) => api.delete(`/groups/${groupId}`),
  addMember: (groupId, data) => api.post(`/groups/${groupId}/members`, data).then((r) => r.data),
  removeMember: (groupId, userId) => api.delete(`/groups/${groupId}/members/${userId}`),
};
