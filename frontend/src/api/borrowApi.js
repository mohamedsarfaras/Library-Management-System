import { client } from './client';

// Backend returns FLAT fields (matching the mock shape), similar to wishlist.
// Assumed shape:
//   { id, bookId, bookTitle, bookAuthor, bookCategory, bookCoverUrl,
//     userId, userName, userEmail,
//     borrowDate, dueDate, returnDate, status, overdue }
//
// Components expect `.book` and `.user` nested objects for the mock shape,
// so we rebuild those from the flat fields. If a field is missing, it falls
// back to null and the UI shows blanks — same behavior as before.

const adaptBorrow = (b) => {
  const hasBook = b.bookTitle != null || b.bookId != null;
  const hasUser = b.userName != null || b.userId != null;

  const book = hasBook
    ? {
        id: b.bookId ?? b.book?.id,
        title: b.bookTitle ?? b.book?.title,
        author: b.bookAuthor ?? b.book?.author,
        category: b.bookCategory ?? b.book?.category,
        coverUrl: b.bookCoverUrl ?? b.book?.coverUrl,
      }
    : b.book ?? null;

  const user = hasUser
    ? {
        id: b.userId ?? b.user?.id,
        name: b.userName ?? b.user?.name,
        email: b.userEmail ?? b.user?.email,
      }
    : b.user ?? null;

  const overdue =
    b.overdue ??
    (b.status === 'BORROWED' &&
      b.dueDate != null &&
      new Date(b.dueDate) < new Date());

  return {
    id: b.id,
    bookId: book?.id ?? b.bookId,
    userId: user?.id ?? b.userId,
    borrowDate: b.borrowDate,
    dueDate: b.dueDate,
    returnDate: b.returnDate,
    status: b.status,
    book,
    user,
    overdue,
  };
};

export const borrowApi = {
  async create(_userId, bookId) {
    const res = await client.post('/api/borrows', { bookId: Number(bookId) });
    return adaptBorrow(res.data);
  },

  async my(_userId) {
    const res = await client.get('/api/borrows/my');
    const list = Array.isArray(res.data) ? res.data : [];
    return list
      .map(adaptBorrow)
      .sort((a, b) => new Date(b.borrowDate) - new Date(a.borrowDate));
  },

  async all() {
    const res = await client.get('/api/borrows');
    const list = Array.isArray(res.data) ? res.data : [];
    return list
      .map(adaptBorrow)
      .sort((a, b) => new Date(b.borrowDate) - new Date(a.borrowDate));
  },

  async return(borrowId) {
    const res = await client.put(`/api/borrows/${borrowId}/return`);
    return adaptBorrow(res.data);
  },
};