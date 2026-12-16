import { isFirebaseConfigured } from './firebase.js';
import * as fbApi from './firebase-api.js';

const qs = (params = {}) => {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v).trim() !== '') sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : '';
};

export async function apiRequest(path, { method = 'GET', body, isFormData = false } = {}) {
  const opts = { method, credentials: 'include', headers: {} };
  if (isFormData) {
    opts.body = body;
  } else if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(path, opts);
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const err = new Error(data?.error || 'Permintaan gagal diproses.');
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

const restAuthApi = {
  login: (payload) => apiRequest('/api/auth/login', { method: 'POST', body: payload }),
  logout: () => apiRequest('/api/auth/logout', { method: 'POST' }),
  me: () => apiRequest('/api/auth/me'),
  updateProfile: (payload) => apiRequest('/api/auth/profile', { method: 'PATCH', body: payload }),
};

const restSupervisionsApi = {
  list: (params) => apiRequest(`/api/supervisions${qs(params)}`),
  get: (id) => apiRequest(`/api/supervisions/${id}`),
  create: (payload, isFormData = false) =>
    apiRequest('/api/supervisions', { method: 'POST', body: payload, isFormData }),
  addComment: (id, payload) =>
    apiRequest(`/api/supervisions/${id}/comments`, { method: 'POST', body: payload }),
  downloadAttachment: (sv) => {
    if (sv?.attachment_url) window.location.assign(sv.attachment_url);
  },
};

const restRevisionsApi = {
  list: (params) => apiRequest(`/api/revisions${qs(params)}`),
  create: (payload) => apiRequest('/api/revisions', { method: 'POST', body: payload }),
  updateStatus: (id, status) =>
    apiRequest(`/api/revisions/${id}/status`, { method: 'PATCH', body: { status } }),
};

const restDocumentsApi = {
  list: (params) => apiRequest(`/api/documents${qs(params)}`),
  get: (id) => apiRequest(`/api/documents/${id}`),
  upload: (file) => {
    const fd = new FormData();
    fd.append('file', file);
    return apiRequest('/api/documents', { method: 'POST', body: fd, isFormData: true });
  },
  addComment: (id, comment) =>
    apiRequest(`/api/documents/${id}/comments`, { method: 'POST', body: { comment } }),
  review: (id, payload) =>
    apiRequest(`/api/documents/${id}/review`, { method: 'POST', body: payload }),
  download: (item) => {
    if (item?.id) window.location.assign(`/api/documents/${item.id}/download`);
  },
};

const restStudentsApi = {
  list: (params) => apiRequest(`/api/students${qs(params)}`),
  get: (id) => apiRequest(`/api/students/${id}`),
};

const restLecturersApi = {
  list: (params) => apiRequest(`/api/lecturers${qs(params)}`),
};

const restAdminApi = {
  stats: () => apiRequest('/api/admin/stats'),
  activity: (params) => apiRequest(`/api/admin/activity${qs(params)}`),
  createStudent: (payload) => apiRequest('/api/admin/students', { method: 'POST', body: payload }),
  updateStudent: (id, payload) => apiRequest(`/api/admin/students/${id}`, { method: 'PATCH', body: payload }),
  deleteStudent: (id) => apiRequest(`/api/admin/students/${id}`, { method: 'DELETE' }),
  setSupervisors: (id, supervisors) =>
    apiRequest(`/api/admin/students/${id}/supervisors`, { method: 'PUT', body: { supervisors } }),
  createLecturer: (payload) => apiRequest('/api/admin/lecturers', { method: 'POST', body: payload }),
  updateLecturer: (id, payload) => apiRequest(`/api/admin/lecturers/${id}`, { method: 'PATCH', body: payload }),
  deleteLecturer: (id) => apiRequest(`/api/admin/lecturers/${id}`, { method: 'DELETE' }),
};

const restNotificationsApi = {
  list: () => apiRequest('/api/notifications'),
  markRead: (id) => apiRequest(`/api/notifications/${id}/read`, { method: 'PATCH' }),
  markAllRead: () => apiRequest('/api/notifications/read-all', { method: 'PATCH' }),
};

export const isFirebaseMode = isFirebaseConfigured;
export const authApi = isFirebaseConfigured ? fbApi.authApi : restAuthApi;
export const supervisionsApi = isFirebaseConfigured ? fbApi.supervisionsApi : restSupervisionsApi;
export const revisionsApi = isFirebaseConfigured ? fbApi.revisionsApi : restRevisionsApi;
export const documentsApi = isFirebaseConfigured ? fbApi.documentsApi : restDocumentsApi;
export const studentsApi = isFirebaseConfigured ? fbApi.studentsApi : restStudentsApi;
export const lecturersApi = isFirebaseConfigured ? fbApi.lecturersApi : restLecturersApi;
export const adminApi = isFirebaseConfigured ? fbApi.adminApi : restAdminApi;
export const notificationsApi = isFirebaseConfigured ? fbApi.notificationsApi : restNotificationsApi;
