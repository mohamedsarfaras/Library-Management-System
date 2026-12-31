import { client } from './client';

// Backend returns a FLAT auth payload:
//   { token, userId, name, email, phone, role }
// Frontend expects:
//   { token, user: { id, name, email, phone, role } }
// Adapter lives here — components never see the raw shape.
const adaptAuth = (data) => ({
  token: data.token,
  user: {
    id: data.userId,
    name: data.name,
    email: data.email,
    phone: data.phone,
    role: data.role,
  },
});

export const authApi = {
  async register({ name, email, phone, password }) {
    const res = await client.post('/api/auth/register', {
      name,
      email,
      phone,
      password,
    });
    return adaptAuth(res.data);
  },

  async login({ email, password }) {
    const res = await client.post('/api/auth/login', { email, password });
    return adaptAuth(res.data);
  },

  async me() {
    // Backend returns a bare string (the email), not a JSON object.
    // Callers use this only to check the token is still valid.
    const res = await client.get('/api/auth/me');
    return res.data;
  },

  async updateProfile({ name, phone }) {
    const res = await client.put('/api/auth/me', { name, phone });
    // Backend returns AuthResponse with token=null; adapt and return the user only.
    const adapted = adaptAuth(res.data);
    return adapted.user;
  },

  async changePassword({ oldPassword, newPassword }) {
    const res = await client.put('/api/auth/password', { oldPassword, newPassword });
    return res.data;
  },
};