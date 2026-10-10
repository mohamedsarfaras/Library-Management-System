const daysFromNow = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString();
};

export const mockFines = [
  // user 2 — overdue borrow 103, fine already issued
  { id: 201, userId: 2, borrowId: 103, amount: 60, reason: 'Overdue 6 days × ₹10', status: 'PENDING', issuedDate: daysFromNow(-5), paidDate: null },

  // user 3 — overdue borrow 106
  { id: 202, userId: 3, borrowId: 106, amount: 110, reason: 'Overdue 11 days × ₹10', status: 'PENDING', issuedDate: daysFromNow(-10), paidDate: null },

  // user 6 — overdue borrow 110
  { id: 203, userId: 6, borrowId: 110, amount: 10, reason: 'Overdue 1 day × ₹10', status: 'PENDING', issuedDate: daysFromNow(0), paidDate: null },

  // user 4 — historical, paid
  { id: 204, userId: 4, borrowId: 108, amount: 220, reason: 'Overdue 22 days × ₹10 (capped)', status: 'PAID', issuedDate: daysFromNow(-21), paidDate: daysFromNow(-19) },

  // user 8 — historical, waived
  { id: 205, userId: 8, borrowId: 112, amount: 40, reason: 'Overdue 4 days × ₹10', status: 'WAIVED', issuedDate: daysFromNow(-16), paidDate: null },
];