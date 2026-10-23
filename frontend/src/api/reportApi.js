import { client } from './client';
import { borrowApi } from './borrowApi';
import { isOverdue } from '../utils/formatters';

const adaptDashboard = (data) => {
  return {
    totalBooks: data.totalBooks ?? data.totalBooksCount ?? 0,
    totalMembers: data.totalMembers ?? data.totalUsers ?? data.membersCount ?? 0,
    currentlyBorrowed: data.currentlyBorrowed ?? data.activeBorrows ?? data.borrowedCount ?? 0,
    overdue: data.overdue ?? data.overdueCount ?? 0,
    totalFines: data.totalFines ?? data.totalFinesAmount ?? data.fineTotal ?? 0,
  };
};

const adaptFines = (data) => ({
  totalCollected: data.totalCollected ?? data.paidTotal ?? 0,
  pending: data.pending ?? data.pendingTotal ?? 0,
  waived: data.waived ?? data.waivedTotal ?? 0,
  issuedThisMonth: data.issuedThisMonth ?? data.monthlyTotal ?? 0,
});

export const reportApi = {
  async dashboard() {
    const res = await client.get('/api/reports/dashboard');
    return adaptDashboard(res.data);
  },

  async categories() {
    const res = await client.get('/api/reports/categories');
    return res.data.map((c) => ({
      name: c.category || c.name || 'Unknown',
      value: c.count || c.value || 0,
    }));
  },

  async mostBorrowed() {
    const res = await client.get('/api/reports/most-borrowed');
    return res.data;
  },

  async activeMembers() {
    const res = await client.get('/api/reports/active-members');
    return res.data;
  },

  async fines() {
    const res = await client.get('/api/reports/fines');
    return adaptFines(res.data);
  },

  async me() {
    const res = await client.get('/api/reports/me');
    return res.data;
  },

  async monthlyBorrowing() {
    const borrows = await borrowApi.all();
    const months = {};
    borrows.forEach((b) => {
      const d = new Date(b.borrowDate);
      const key = d.toLocaleString('en-IN', { month: 'short' });
      months[key] = (months[key] || 0) + 1;
    });
    const order = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return order
      .filter((m) => months[m])
      .map((m) => ({ month: m, count: months[m] }));
  },

  async overdueStats() {
    const borrows = await borrowApi.all();
    const now = new Date();
    let under3Days = 0, under7Days = 0, over7Days = 0;

    borrows.forEach((b) => {
      // Use isOverdue directly
      if (isOverdue(b.dueDate) && b.status !== 'RETURNED') {
        const due = new Date(b.dueDate);
        const diffTime = now - due;
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays < 3) under3Days++;
        else if (diffDays <= 7) under7Days++;
        else over7Days++;
      }
    });

    return { total: under3Days + under7Days + over7Days, under3Days, under7Days, over7Days };
  },
};