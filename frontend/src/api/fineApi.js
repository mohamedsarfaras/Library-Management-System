import { mockFines } from '../mock/fines';
import { mockBorrows } from '../mock/borrows';
import { mockUsers } from '../mock/users';
import { mockBooks } from '../mock/books';
import { delay } from '../mock/delay';

let fines = [...mockFines];

const hydrate = (f) => {
  const borrow = mockBorrows.find((b) => b.id === f.borrowId);
  const user = mockUsers.find((u) => u.id === f.userId);
  const book = borrow ? mockBooks.find((b) => b.id === borrow.bookId) : null;
  return {
    ...f,
    user: user ? { id: user.id, name: user.name, email: user.email } : null,
    book: book ? { id: book.id, title: book.title, author: book.author } : null,
    borrow: borrow
      ? { id: borrow.id, borrowDate: borrow.borrowDate, dueDate: borrow.dueDate }
      : null,
  };
};

const overdueDays = (dueDate) => {
  const diff = Date.now() - new Date(dueDate).getTime();
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
};

export const fineApi = {
  async issueForBorrow(borrowId) {
    await delay();
    const borrow = mockBorrows.find((b) => b.id === Number(borrowId));
    if (!borrow) throw new Error('Borrow not found');
    if (fines.some((f) => f.borrowId === Number(borrowId)))
      throw new Error('Fine already issued for this borrow');

    const days = overdueDays(borrow.dueDate);
    if (days <= 0) throw new Error('Borrow is not overdue');

    const amount = Math.min(days * 10, 500);
    const f = {
      id: Math.max(0, ...fines.map((x) => x.id)) + 1,
      userId: borrow.userId,
      borrowId: borrow.id,
      amount,
      reason: `Overdue ${days} day${days > 1 ? 's' : ''} × ₹10${
        days * 10 > 500 ? ' (capped at ₹500)' : ''
      }`,
      status: 'PENDING',
      issuedDate: new Date().toISOString(),
      paidDate: null,
      waiveRequested: false,
    };
    fines = [f, ...fines];
    return hydrate(f);
  },

  async pay(fineId) {
    await delay();
    const idx = fines.findIndex((f) => f.id === Number(fineId));
    if (idx === -1) throw new Error('Fine not found');
    if (fines[idx].status !== 'PENDING')
      throw new Error(`Fine is already ${fines[idx].status}`);
    fines[idx] = {
      ...fines[idx],
      status: 'PAID',
      paidDate: new Date().toISOString(),
      waiveRequested: false,
    };
    return hydrate(fines[idx]);
  },

  async waive(fineId) {
    await delay();
    const idx = fines.findIndex((f) => f.id === Number(fineId));
    if (idx === -1) throw new Error('Fine not found');
    if (fines[idx].status !== 'PENDING')
      throw new Error(`Fine is already ${fines[idx].status}`);
    fines[idx] = {
      ...fines[idx],
      status: 'WAIVED',
      waiveRequested: false,
    };
    return hydrate(fines[idx]);
  },

  async requestWaive(fineId) {
    await delay();
    const idx = fines.findIndex((f) => f.id === Number(fineId));
    if (idx === -1) throw new Error('Fine not found');
    if (fines[idx].status !== 'PENDING')
      throw new Error('Can only request waive for pending fines');
    fines[idx] = { ...fines[idx], waiveRequested: true };
    return hydrate(fines[idx]);
  },

  async declineWaive(fineId) {
    await delay();
    const idx = fines.findIndex((f) => f.id === Number(fineId));
    if (idx === -1) throw new Error('Fine not found');
    fines[idx] = { ...fines[idx], waiveRequested: false };
    return hydrate(fines[idx]);
  },

  async my(userId) {
    await delay();
    return fines
      .filter((f) => f.userId === userId)
      .map(hydrate)
      .sort((a, b) => new Date(b.issuedDate) - new Date(a.issuedDate));
  },

  async all() {
    await delay();
    return fines
      .map(hydrate)
      .sort((a, b) => new Date(b.issuedDate) - new Date(a.issuedDate));
  },
};