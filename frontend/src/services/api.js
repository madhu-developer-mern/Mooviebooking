const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";
const WS_BASE = API_BASE.replace(/^http/i, "ws");

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  });

  const raw = await response.text();
  const data = raw ? JSON.parse(raw) : {};

  if (!response.ok) {
    const message = data?.detail || data?.message || `Request failed (${response.status})`;
    throw new Error(message);
  }
  return data;
}

function authHeaders(token) {
  if (!token) return {};
  return {
    Authorization: `Bearer ${token}`
  };
}

export const api = {
  wsBase: WS_BASE,
  register: (payload) =>
    request("/auth/register", { method: "POST", body: JSON.stringify(payload) }),
  login: (payload) =>
    request("/auth/login", { method: "POST", body: JSON.stringify(payload) }),
  me: (token) => request("/auth/me", { headers: authHeaders(token) }),
  getMenu: (token) => request("/home/menu", { headers: authHeaders(token) }),
  getDashboard: (token) => request("/home/dashboard", { headers: authHeaders(token) }),
  createRailwayBooking: (token, payload) =>
    request("/bookings/railway", {
      method: "POST",
      headers: authHeaders(token),
      body: JSON.stringify(payload)
    }),
  listRailwayBookings: (token) =>
    request("/bookings/railway", { headers: authHeaders(token) }),
  createBusBooking: (token, payload) =>
    request("/bookings/bus", {
      method: "POST",
      headers: authHeaders(token),
      body: JSON.stringify(payload)
    }),
  listBusBookings: (token) => request("/bookings/bus", { headers: authHeaders(token) }),
  listMovieShows: (token) => request("/bookings/movie/shows", { headers: authHeaders(token) }),
  getMovieSeats: (token, showId) =>
    request(`/bookings/movie/shows/${showId}/seats`, { headers: authHeaders(token) }),
  createMovieBooking: (token, payload) =>
    request("/bookings/movie", {
      method: "POST",
      headers: authHeaders(token),
      body: JSON.stringify(payload)
    }),
  listMovieBookings: (token) => request("/bookings/movie", { headers: authHeaders(token) }),
  createPayment: (token, payload) =>
    request("/payments", {
      method: "POST",
      headers: authHeaders(token),
      body: JSON.stringify(payload)
    }),
  listPayments: (token) => request("/payments", { headers: authHeaders(token) }),
  getProfile: (token) => request("/profile", { headers: authHeaders(token) }),
  updateProfile: (token, payload) =>
    request("/profile", {
      method: "PUT",
      headers: authHeaders(token),
      body: JSON.stringify(payload)
    })
};
