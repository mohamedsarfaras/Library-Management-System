import { client } from './client';

const adaptFine = (f) => {
  const hasUser = f.userName != null || f.userEmail != null || f.userId != null;
  const hasBook = f.bookTitle != null || f.bookId != null;

  const user = hasUser
    ? { id: f.userId, name: f.userName, email: f.userEmail }
    : null;

  const book = hasBook
    ? { id: f.bookId, title: f.bookTitle }
    : null;

  const borrow =
    f.borrowId != null
      ? {
          id: f.borrowId,
          borrowDate: f.borrowDate,
          dueDate: f.dueDate,
        }
      : null;

  return {
    id: f.id,
    userId: f.userId,
    borrowId: f.borrowId,
    bookId: f.bookId,
    amount: f.amount,
    reason: f.reason,
    status: f.status,
    issuedDate: f.issuedDate,
    paidDate: f.paidDate,
    waiveRequested: f.waiveRequested ?? false,
    user,
    book,
    borrow,
  };
};

export const fineApi = {
  async issueForBorrow(borrowId) {
    const res = await client.post(`/api/fines/borrow/${borrowId}`);
    return adaptFine(res.data);
  },

  async pay(fineId) {
    const res = await client.put(`/api/fines/${fineId}/pay`);
    return adaptFine(res.data);
  },

  async waive(fineId) {
    const res = await client.put(`/api/fines/${fineId}/waive`);
    return adaptFine(res.data);
  },

  async requestWaive(fineId) {
    const res = await client.put(`/api/fines/${fineId}/request-waive`);
    return adaptFine(res.data);
  },

  async declineWaive(fineId) {
    const res = await client.put(`/api/fines/${fineId}/decline-waive`);
    return adaptFine(res.data);
  },

  async my(_userId) {
    const res = await client.get('/api/fines/my');
    const list = Array.isArray(res.data) ? res.data : [];
    return list.map(adaptFine);
  },

  async all() {
    const res = await client.get('/api/fines');
    const list = Array.isArray(res.data) ? res.data : [];
    return list.map(adaptFine);
  },
};