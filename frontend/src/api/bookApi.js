// Real: GET /api/books, GET /api/books/:id, POST/PUT/DELETE (ADMIN)
import { mockBooks } from '../mock/books';
import { delay } from '../mock/delay';

// Working copy so mutations persist for the session
let books = [...mockBooks];

export const bookApi = {
    async getAll({
    search = '',
    category = '',
    availability = '', // '' | 'Available' | 'Out of stock'
    page = 1,
    size = 8,
    sortBy = 'title',
    dir = 'asc',
  } = {}) {
    await delay();
    let list = [...books];

    if (search.trim()) {
      const s = search.toLowerCase();
      list = list.filter(
        (b) =>
          b.title.toLowerCase().includes(s) ||
          b.author.toLowerCase().includes(s) ||
          (b.isbn || '').toLowerCase().includes(s)
      );
    }
    if (category) list = list.filter((b) => b.category === category);
    if (availability === 'Available') list = list.filter((b) => b.availableQty > 0);
    if (availability === 'Out of stock') list = list.filter((b) => b.availableQty === 0);

    list.sort((a, b) => {
      const A = String(a[sortBy] ?? '').toLowerCase();
      const B = String(b[sortBy] ?? '').toLowerCase();
      if (A < B) return dir === 'asc' ? -1 : 1;
      if (A > B) return dir === 'asc' ? 1 : -1;
      return 0;
    });

    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / size));
    const start = (page - 1) * size;
    const items = list.slice(start, start + size);

    return { items, total, totalPages, page, size };
  },

  async getById(id) {
    await delay();
    const b = books.find((x) => x.id === Number(id));
    if (!b) throw new Error('Book not found');
    return { ...b };
  },

  async create(payload) {
    await delay();
    const id = Math.max(0, ...books.map((b) => b.id)) + 1;
    const book = {
      id,
      ...payload,
      availableQty: payload.quantity,
      active: true,
    };
    books = [book, ...books];
    return { ...book };
  },

  async update(id, payload) {
    await delay();
    const idx = books.findIndex((b) => b.id === Number(id));
    if (idx === -1) throw new Error('Book not found');
    const borrowed = books[idx].quantity - books[idx].availableQty;
    if (payload.quantity != null && payload.quantity < borrowed) {
      throw new Error(`Quantity cannot be less than ${borrowed} (currently borrowed)`);
    }
    const updated = { ...books[idx], ...payload };
    if (payload.quantity != null) {
      updated.availableQty = payload.quantity - borrowed;
    }
    books[idx] = updated;
    return { ...updated };
  },

  async remove(id) {
    await delay();
    const idx = books.findIndex((b) => b.id === Number(id));
    if (idx === -1) throw new Error('Book not found');
    // Soft delete
    books[idx] = { ...books[idx], active: false };
    return { ok: true };
  },
};