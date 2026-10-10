// Real: GET /api/reports/dashboard|categories|most-borrowed|active-members|fines|me
import { mockReports, mockUserReports } from '../mock/reports';
import { delay } from '../mock/delay';

export const reportApi = {
  async dashboard() {
    await delay();
    return { ...mockReports.dashboard };
  },

  async categories() {
    await delay();
    return [...mockReports.categories];
  },

    async mostBorrowed() {
    await delay();
    // Enrich report entries with full book details for card rendering
    const { mockBooks } = await import('../mock/books');
    return mockReports.mostBorrowed.map((entry) => {
      const book = mockBooks.find((b) => b.id === entry.bookId);
      return {
        ...entry,
        ...(book || {}),
        id: entry.bookId,
        borrowCount: entry.borrowCount,
      };
    });
  },

  async activeMembers() {
    await delay();
    return [...mockReports.activeMembers];
  },

  async fines() {
    await delay();
    return { ...mockReports.fineStats };
  },

  async overdueStats() {
    await delay();
    return { ...mockReports.overdueStats };
  },

  async monthlyBorrowing() {
    await delay();
    return [...mockReports.monthlyBorrowing];
  },

  async me() {
    await delay();
    return { ...mockUserReports };
  },
};