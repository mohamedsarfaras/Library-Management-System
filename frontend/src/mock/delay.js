// Simulates network latency so loading states are real.
export const delay = (ms = 350) => new Promise((res) => setTimeout(res, ms));