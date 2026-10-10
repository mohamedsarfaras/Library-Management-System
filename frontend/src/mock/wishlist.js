const daysFromNow = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString();
};

export const mockWishlist = [
  { id: 301, userId: 2, bookId: 2, addedAt: daysFromNow(-7) },
  { id: 302, userId: 2, bookId: 6, addedAt: daysFromNow(-2) },
  { id: 303, userId: 3, bookId: 5, addedAt: daysFromNow(-1) },
  { id: 304, userId: 6, bookId: 1, addedAt: daysFromNow(-3) },
];