// Real: GET /api/members, GET /api/members/:id,
//       PUT /api/members/:id/activate|deactivate, PUT /api/members/:id/role?role=ADMIN|USER
import { mockUsers } from '../mock/users';
import { mockBorrows } from '../mock/borrows';
import { mockFines } from '../mock/fines';
import { delay } from '../mock/delay';

let users = [...mockUsers];

const hydrate = (u) => {
  const booksBorrowed = mockBorrows.filter(
    (b) => b.userId === u.id && b.status === 'BORROWED'
  ).length;
  const outstandingFine = mockFines
    .filter((f) => f.userId === u.id && f.status === 'PENDING')
    .reduce((sum, f) => sum + f.amount, 0);
  return { ...u, booksBorrowed, outstandingFine };
};

export const memberApi = {
  async list({ search = '', status = '', role = '' } = {}) {
    await delay();
    let list = users.map(hydrate);
    if (search.trim()) {
      const s = search.toLowerCase();
      list = list.filter(
        (u) =>
          u.name.toLowerCase().includes(s) ||
          u.email.toLowerCase().includes(s)
      );
    }
    if (status) {
      const wantActive = status === 'Active';
      list = list.filter((u) => u.active === wantActive);
    }
    if (role) list = list.filter((u) => u.role === role);
    return list;
  },

  async getById(id) {
    await delay();
    const u = users.find((x) => x.id === Number(id));
    if (!u) throw new Error('Member not found');
    return hydrate(u);
  },

  async activate(id) {
    await delay();
    const idx = users.findIndex((u) => u.id === Number(id));
    if (idx === -1) throw new Error('Member not found');
    users[idx] = { ...users[idx], active: true };
    return hydrate(users[idx]);
  },

  async deactivate(id) {
    await delay();
    const idx = users.findIndex((u) => u.id === Number(id));
    if (idx === -1) throw new Error('Member not found');
    users[idx] = { ...users[idx], active: false };
    return hydrate(users[idx]);
  },

  /**
   * Change a member's role. Rules:
   *  - New role must be ADMIN or USER
   *  - Cannot change your own role
   *  - Cannot demote the last remaining admin
   *  - Promoting an inactive user also activates them
   */
  async changeRole(id, newRole, actingUserId) {
    await delay();

    if (newRole !== 'ADMIN' && newRole !== 'USER') {
      throw new Error('Invalid role');
    }

    const idx = users.findIndex((u) => u.id === Number(id));
    if (idx === -1) throw new Error('Member not found');

    const target = users[idx];

    if (target.role === newRole) {
      throw new Error(`Already ${newRole}`);
    }

    if (actingUserId != null && Number(actingUserId) === target.id) {
      throw new Error('You cannot change your own role');
    }

    if (newRole === 'USER' && target.role === 'ADMIN') {
      const adminCount = users.filter((u) => u.role === 'ADMIN').length;
      if (adminCount <= 1) {
        throw new Error('Cannot demote the last remaining admin');
      }
    }

    const next = { ...target, role: newRole };

    // Promote → also activate (a deactivated admin can't log in anyway)
    if (newRole === 'ADMIN' && !next.active) {
      next.active = true;
    }

    users[idx] = next;
    return hydrate(next);
  },
};