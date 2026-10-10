// Real: POST /api/auth/register, POST /api/auth/login, GET /api/auth/me
import { delay } from '../mock/delay';

export const authApi = {
  async register(_payload) {
    await delay();
    // Wired to AuthContext.register (mock) for now.
    return { ok: true };
  },

  async login(_payload) {
    await delay();
    return { ok: true };
  },

  async me() {
    await delay();
    return { ok: true };
  },
};