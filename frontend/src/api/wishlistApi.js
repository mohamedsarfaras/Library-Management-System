import { client } from './client';

// Backend returns the EXACT shape the mock did:
//   { id, bookId, bookTitle, bookAuthor, bookCategory, bookCoverUrl, availableQty, addedAt }
// No adapter needed — pass through.
export const wishlistApi = {
  async my(_userId) {
    const res = await client.get('/api/wishlist');
    const list = Array.isArray(res.data) ? res.data : [];
    return list.sort((a, b) => new Date(b.addedAt) - new Date(a.addedAt));
  },

  async add(_userId, bookId) {
    const res = await client.post(`/api/wishlist/${bookId}`);
    return res.data;
  },

  async remove(_userId, bookId) {
    await client.delete(`/api/wishlist/${bookId}`);
    return { ok: true };
  },

  async has(_userId, bookId) {
    // No backend endpoint — resolve from my()
    const res = await client.get('/api/wishlist');
    const list = Array.isArray(res.data) ? res.data : [];
    return list.some((w) => w.bookId === Number(bookId));
  },
};