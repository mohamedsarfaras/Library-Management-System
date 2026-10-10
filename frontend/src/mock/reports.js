export const mockReports = {
  dashboard: {
    totalBooks: 248,
    totalMembers: 142,
    currentlyBorrowed: 37,
    overdue: 9,
    totalFines: 4250,
    activeMembers: 128,
  },
  categories: [
    { category: 'Software Engineering', count: 42 },
    { category: 'History', count: 28 },
    { category: 'Self Development', count: 51 },
    { category: 'Fiction', count: 63 },
    { category: 'Computer Science', count: 34 },
    { category: 'Science Fiction', count: 30 },
  ],
    mostBorrowed: [
    { bookId: 1, title: 'Clean Code', author: 'Robert C. Martin', coverUrl: 'https://covers.openlibrary.org/b/isbn/9780132350884-M.jpg', borrowCount: 34 },
    { bookId: 4, title: 'Atomic Habits', author: 'James Clear', coverUrl: 'https://covers.openlibrary.org/b/isbn/9780735211292-M.jpg', borrowCount: 28 },
    { bookId: 3, title: 'Sapiens', author: 'Yuval Noah Harari', coverUrl: 'https://covers.openlibrary.org/b/isbn/9780062316097-M.jpg', borrowCount: 22 },
    { bookId: 7, title: 'Dune', author: 'Frank Herbert', coverUrl: 'https://covers.openlibrary.org/b/isbn/9780441013593-M.jpg', borrowCount: 19 },
    { bookId: 2, title: 'The Pragmatic Programmer', author: 'Andrew Hunt & David Thomas', coverUrl: 'https://covers.openlibrary.org/b/isbn/9780201616224-M.jpg', borrowCount: 17 },
  ],
  activeMembers: [
    { userId: 3, name: 'Arjun Mehta', borrowCount: 12 },
    { userId: 4, name: 'Priya Sharma', borrowCount: 11 },
    { userId: 6, name: 'Sneha Iyer', borrowCount: 10 },
    { userId: 8, name: 'Anita Desai', borrowCount: 8 },
    { userId: 2, name: 'Test User', borrowCount: 7 },
  ],
  monthlyBorrowing: [
    { month: 'May', count: 42 },
    { month: 'Jun', count: 55 },
    { month: 'Jul', count: 48 },
    { month: 'Aug', count: 61 },
    { month: 'Sep', count: 72 },
    { month: 'Oct', count: 39 },
  ],
  overdueStats: {
    total: 9,
    under3Days: 3,
    under7Days: 4,
    over7Days: 2,
  },
  fineStats: {
    totalCollected: 18420,
    pending: 4250,
    waived: 620,
    issuedThisMonth: 1050,
  },
};

// Personal stats (USER dashboard)
export const mockUserReports = {
  currentlyBorrowed: 3,
  dueSoon: 1,
  overdue: 1,
  wishlistCount: 2,
  outstandingFines: 60,
  totalBorrowed: 14,
  totalReturned: 11,
  favoriteCategory: 'Software Engineering',
};