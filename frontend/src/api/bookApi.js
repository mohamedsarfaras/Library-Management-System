import { client } from './client';

// Adapter: mock pagination (1-based) <-> backend (0-based)
// Backend only supports availableOnly=true|false (no "out of stock only").
// For "Out of stock" we fetch all and filter client-side.
const toBackendParams = ({ search, category, availability, page, size, sortBy, dir }) => {
  const params = {
    page: Math.max(0, (page ?? 1) - 1),
    size: size ?? 8,
  };
  if (search?.trim()) params.search = search.trim();
  if (category) params.category = category;
  if (availability === 'Available') params.availableOnly = true;
  // "Out of stock" handled client-side — don't send availableOnly
  if (sortBy) params.sortBy = sortBy;
  if (dir) params.dir = dir;
  return params;
};

const adaptPage = (data, { page, size, availability }) => {
  let items = data.content ?? [];

  // Client-side filter for "Out of stock"
  if (availability === 'Out of stock') {
    items = items.filter((b) => (b.availableQty ?? 0) === 0);
  }

  return {
    items,
    total: data.totalElements ?? 0,
    totalPages: data.totalPages ?? 1,
    page: page ?? 1,
    size: size ?? data.size ?? 8,
  };
};

export const bookApi = {
  async getAll(filters = {}) {
    const res = await client.get('/api/books', { params: toBackendParams(filters) });
    return adaptPage(res.data, filters);
  },

  async getById(id) {
    const res = await client.get(`/api/books/${id}`);
    return res.data;
  },

  async create(payload) {
    const res = await client.post('/api/books', payload);
    return res.data;
  },

  async update(id, payload) {
    const res = await client.put(`/api/books/${id}`, payload);
    return res.data;
  },

  async remove(id) {
    await client.delete(`/api/books/${id}`);
    return { ok: true };
  },
};