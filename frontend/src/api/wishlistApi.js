// Real: GET /api/wishlist, POST /api/wishlist/:bookId, DELETE /api/wishlist/:bookId
import { mockWishlist } from '../mock/wishlist';
import { mockBooks } from '../mock/books';
import { delay } from '../mock/delay';

let wishlist = [...mockWishlist];

const hydrate = (w) => {
  const book = mockBooks.find((b) => b.id === w.bookId);
  return {
    id: w.id,
    bookId: w.bookId,
    bookTitle: book?.title,
    bookAuthor: book?.author,
    bookCategory: book?.category,
    bookCoverUrl: book?.coverUrl,
    availableQty: book?.availableQty ?? 0,
    addedAt: w.addedAt,
  };
};

export const wishlistApi = {
  async my(userId) {
    await delay();
    return wishlist
      .filter((w) => w.userId === userId)
      .map(hydrate)
      .sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt));
  },

  async add(userId, bookId) {
    await delay();
    if (wishlist.some((w) => w.userId === userId && w.bookId === Number(bookId))) {
      throw new Error('Book already in wishlist');
    }
    const w = {
      id: Math.max(0, ...wishlist.map((x) => x.id)) + 1,
      userId,
      bookId: Number(bookId),
      addedAt: new Date().toISOString(),
    };
    wishlist = [w, ...wishlist];
    return hydrate(w);
  },

  async remove(userId, bookId) {
    await delay();
    const before = wishlist.length;
    wishlist = wishlist.filter(
      (w) => !(w.userId === userId && w.bookId === Number(bookId))
    );
    if (wishlist.length === before) throw new Error('Not in wishlist');
    return { ok: true };
  },

  async has(userId, bookId) {
    return wishlist.some(
      (w) => w.userId === userId && w.bookId === Number(bookId)
    );
  },
};