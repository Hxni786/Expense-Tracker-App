/**
 * @fileoverview Centralised API configuration and fetch wrapper.
 * Update BASE_URL to your machine's LAN IP when testing on a physical device.
 */

// On Android emulator use 10.0.2.2; iOS simulator can use localhost.
// For physical device use your machine's LAN IP e.g. 192.168.1.X
// Use the current domain's hostname for the API to ensure connectivity on both localhost and LAN.
const HOST = typeof window !== 'undefined' ? window.location.hostname : '192.168.100.55';
export const BASE_URL = `http://${HOST}:3000/api`;

/**
 * Generic API request helper with consistent error handling.
 *
 * @param {string} endpoint  - Path after /api  (e.g. '/expenses')
 * @param {RequestInit} [options={}] - Fetch options
 * @returns {Promise<any>}   - Parsed JSON data
 * @throws  Will throw an Error with a user-friendly message on failure.
 */
export async function apiRequest(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;

  const config = {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  };

  try {
    console.log(`[API] Fetching: ${url}`);
    const response = await fetch(url, config);
    const json     = await response.json();

    if (!response.ok || !json.success) {
      const msg = json?.message
        || json?.errors?.map(e => e.message).join(', ')
        || `Request failed (${response.status})`;
      throw new Error(msg);
    }

    return json;
  } catch (err) {
    console.error(`[API ERROR] Failed to fetch ${url}:`, err);
    if (err.name === 'TypeError') {
      // Network error / cannot reach server
      throw new Error('Cannot reach server. Check your connection.');
    }
    throw err;
  }
}

// ─── Typed API helpers ──────────────────────────────────────

export const api = {
  /* Categories */
  getCategories: () =>
    apiRequest('/categories'),

  /* Expenses */
  getExpenses: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params)
        .filter(([, v]) => v !== undefined && v !== null)
        .map(([k, v]) => [k, String(v)])
    ).toString();
    return apiRequest(`/expenses${qs ? `?${qs}` : ''}`);
  },

  createExpense: (body) =>
    apiRequest('/expenses', { method: 'POST', body: JSON.stringify(body) }),

  updateExpense: (id, body) =>
    apiRequest(`/expenses/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  deleteExpense: (id) =>
    apiRequest(`/expenses/${id}`, { method: 'DELETE' }),

  /* Reports */
  getCategoryReport: (month, year) =>
    apiRequest(`/reports/by-category?month=${month}&year=${year}`),

  getTrendReport: (months = 6) =>
    apiRequest(`/reports/trend?months=${months}`),

  getMonthlyReport: (year) =>
    apiRequest(`/reports/monthly?year=${year}`),
};
