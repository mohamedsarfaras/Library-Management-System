import { client } from './client';

// Backend returns a FLAT auth payload:
//   { token, userId, name, email, role }
// Frontend expects:
//   { token, user: { id, name, email, role } }
// Adapter lives here — components never see the raw shape.
const adaptAuth = (data) => ({
  token: data.token,
  user: {
    id: data.userId,
    name: data.name,
    email: data.email,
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
};