// Real: POST /api/borrows, GET /api/borrows/my, GET /api/borrows, PUT /api/borrows/:id/return
import { mockBorrows } from '../mock/borrows';
import { mockBooks } from '../mock/books';
import { mockUsers } from '../mock/users';
import { delay } from '../mock/delay';

let borrows = [...mockBorrows];
let books = [...mockBooks];

const hydrate = (b) => {
  const book = books.find((x) => x.id === b.bookId);
  const user = mockUsers.find((u) => u.id === b.userId);
  return {
    ...b,
    book: book ? { id: book.id, title: book.title, author: book.author, category: book.category, coverUrl: book.coverUrl } : null,
    user: user ? { id: user.id, name: user.name, email: user.email } : null,
    overdue: b.status === 'BORROWED' && new Date(b.dueDate) < new Date(),
  };
};

const activeBorrowsForUser = (userId) =>
  borrows.filter((b) => b.userId === userId && b.status === 'BORROWED');

export const borrowApi = {
  async create(userId, bookId) {
    await delay();
    const book = books.find((b) => b.id === Number(bookId));
    if (!book) throw new Error('Book not found');
    if (book.availableQty <= 0) throw new Error('Book is out of stock');

    const active = activeBorrowsForUser(userId);
    if (active.length >= 5) throw new Error('Borrow limit reached (max 5)');
    if (active.some((b) => b.bookId === Number(bookId)))
      throw new Error('You already borrowed this book');

    const borrowDate = new Date();
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 14);

    const b = {
      id: Math.max(0, ...borrows.map((x) => x.id)) + 1,
      userId,
      bookId: Number(bookId),
      borrowDate: borrowDate.toISOString(),
      dueDate: dueDate.toISOString(),
      returnDate: null,
      status: 'BORROWED',
    };
    borrows = [b, ...borrows];

    // Decrement stock
    const idx = books.findIndex((x) => x.id === Number(bookId));
    books[idx] = { ...books[idx], availableQty: books[idx].availableQty - 1 };

    return hydrate(b);
  },

  async my(userId) {
    await delay();
    return borrows
      .filter((b) => b.userId === userId)
      .map(hydrate)
      .sort((a, b) => new Date(b.borrowDate) - new Date(a.borrowDate));
  },

  async all() {
    await delay();
    return borrows
      .map(hydrate)
      .sort((a, b) => new Date(b.borrowDate) - new Date(a.borrowDate));
  },

  async return(borrowId) {
    await delay();
    const idx = borrows.findIndex((b) => b.id === Number(borrowId));
    if (idx === -1) throw new Error('Borrow record not found');
    if (borrows[idx].status === 'RETURNED') throw new Error('Already returned');

    borrows[idx] = {
      ...borrows[idx],
      status: 'RETURNED',
      returnDate: new Date().toISOString(),
    };

    // Increment stock
    const bi = books.findIndex((x) => x.id === borrows[idx].bookId);
    if (bi !== -1) {
      books[bi] = { ...books[bi], availableQty: books[bi].availableQty + 1 };
    }

    return hydrate(borrows[idx]);
  },
};