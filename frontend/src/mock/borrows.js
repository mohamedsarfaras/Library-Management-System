// Dates are relative to "now" so overdue/due-soon are always meaningful.
const daysFromNow = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString();
};

export const mockBorrows = [
  // user 2 (Test User) — the logged-in USER session
  { id: 101, userId: 2, bookId: 1, borrowDate: daysFromNow(-10), dueDate: daysFromNow(4),  returnDate: null, status: 'BORROWED' },
  { id: 102, userId: 2, bookId: 4, borrowDate: daysFromNow(-3),  dueDate: daysFromNow(11), returnDate: null, status: 'BORROWED' },
  { id: 103, userId: 2, bookId: 3, borrowDate: daysFromNow(-20), dueDate: daysFromNow(-6), returnDate: null, status: 'BORROWED' }, // OVERDUE
  { id: 104, userId: 2, bookId: 5, borrowDate: daysFromNow(-40), dueDate: daysFromNow(-26), returnDate: daysFromNow(-28), status: 'RETURNED' },

  // user 3 Arjun
  { id: 105, userId: 3, bookId: 2, borrowDate: daysFromNow(-5),  dueDate: daysFromNow(9),  returnDate: null, status: 'BORROWED' },
  { id: 106, userId: 3, bookId: 7, borrowDate: daysFromNow(-25), dueDate: daysFromNow(-11), returnDate: null, status: 'BORROWED' }, // OVERDUE

  // user 4 Priya
  { id: 107, userId: 4, bookId: 6, borrowDate: daysFromNow(-2),  dueDate: daysFromNow(12), returnDate: null, status: 'BORROWED' },
  { id: 108, userId: 4, bookId: 8, borrowDate: daysFromNow(-35), dueDate: daysFromNow(-21), returnDate: daysFromNow(-22), status: 'RETURNED' },

  // user 6 Sneha
  { id: 109, userId: 6, bookId: 1, borrowDate: daysFromNow(-1),  dueDate: daysFromNow(13), returnDate: null, status: 'BORROWED' },
  { id: 110, userId: 6, bookId: 3, borrowDate: daysFromNow(-15), dueDate: daysFromNow(-1), returnDate: null, status: 'BORROWED' }, // OVERDUE

  // user 7 Karan
  { id: 111, userId: 7, bookId: 4, borrowDate: daysFromNow(-7),  dueDate: daysFromNow(7),  returnDate: null, status: 'BORROWED' },

  // user 8 Anita
  { id: 112, userId: 8, bookId: 5, borrowDate: daysFromNow(-30), dueDate: daysFromNow(-16), returnDate: daysFromNow(-17), status: 'RETURNED' },
  { id: 113, userId: 8, bookId: 7, borrowDate: daysFromNow(-4),  dueDate: daysFromNow(10), returnDate: null, status: 'BORROWED' },

  // user 10 Neha
  { id: 114, userId: 10, bookId: 2, borrowDate: daysFromNow(-9), dueDate: daysFromNow(5),  returnDate: null, status: 'BORROWED' },
];