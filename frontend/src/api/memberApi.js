import { client } from './client';

// Backend MemberResponse has:
// { id, name, email, phone, role, active, joinedDate, activeBorrows, pendingFineTotal }
//
// Mock components expect:
// { id, name, email, phone, role, active, joinedDate, booksBorrowed, outstandingFine }

const adaptMember = (u) => ({
  id: u.id,
  name: u.name,
  email: u.email,
  phone: u.phone,
  role: u.role,
  active: u.active,
  joinedDate: u.joinedDate,
  booksBorrowed: u.activeBorrows ?? 0,
  outstandingFine: u.pendingFineTotal ?? 0,
});

export const memberApi = {
  async list(filters = {}) {
    const res = await client.get('/api/members');
    let list = Array.isArray(res.data) ? res.data.map(adaptMember) : [];

    // Client-side filtering (backend returns all)
    if (filters.search?.trim()) {
      const s = filters.search.toLowerCase();
      list = list.filter(
        (u) =>
          (u.name || '').toLowerCase().includes(s) ||
          (u.email || '').toLowerCase().includes(s)
      );
    }
    if (filters.status) {
      const wantActive = filters.status === 'Active';
      list = list.filter((u) => u.active === wantActive);
    }
    if (filters.role) {
      list = list.filter((u) => u.role === filters.role);
    }

    return list;
  },

  async getById(id) {
    const res = await client.get(`/api/members/${id}`);
    return adaptMember(res.data);
  },

  async activate(id) {
    const res = await client.put(`/api/members/${id}/activate`);
    return adaptMember(res.data);
  },

  async deactivate(id) {
    const res = await client.put(`/api/members/${id}/deactivate`);
    return adaptMember(res.data);
  },

  async changeRole(id, newRole, actingUserId) {
    // actingUserId is passed by the UI but the backend derives it from JWT
    const res = await client.put(`/api/members/${id}/role`, { role: newRole });
    return adaptMember(res.data);
  },
};