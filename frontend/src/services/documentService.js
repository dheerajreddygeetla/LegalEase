import api from './api';

export const uploadDocument = async (formData) => {
  return api.post('/documents/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
};

export const getDocuments = async () => {
  return api.get('/documents');
};

export const getDocument = async (id) => {
  return api.get(`/documents/${id}`);
};

export const deleteDocument = async (id) => {
  return api.delete(`/documents/${id}`);
};

export const downloadDocumentFile = async (id, filename) => {
  const response = await api.get(`/documents/${id}/file`, {
    responseType: 'blob',
  });
  const url = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename || 'document');
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

