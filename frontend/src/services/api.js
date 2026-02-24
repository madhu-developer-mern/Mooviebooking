const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";
const WS_BASE = API_BASE.replace(/^http/i, "ws");

async function request(path, options = {}) {
  // Build the final options properly
  const finalOptions = {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  };

  // Add body if present and ensure it's a string
  if (options.body) {
    finalOptions.body = typeof options.body === "string" ? options.body : JSON.stringify(options.body);
  }

  const response = await fetch(`${API_BASE}${path}`, finalOptions);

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
    request("/auth/register", { method: "POST", body: payload }),
  login: (payload) =>
    request("/auth/login", { method: "POST", body: payload }),
  me: (token) => request("/auth/me", { headers: authHeaders(token) }),
  getMenu: (token) => request("/home/menu", { headers: authHeaders(token) }),
  getDashboard: (token) => request("/home/dashboard", { headers: authHeaders(token) }),
  createRailwayBooking: (token, payload) =>
    request("/bookings/railway", {
      method: "POST",
      headers: authHeaders(token),
      body: payload
    }),
  listRailwayBookings: (token) =>
    request("/bookings/railway", { headers: authHeaders(token) }),
  createBusBooking: (token, payload) =>
    request("/bookings/bus", {
      method: "POST",
      headers: authHeaders(token),
      body: payload
    }),
  listBusBookings: (token) => request("/bookings/bus", { headers: authHeaders(token) }),
  listMovieShows: (token) => request("/bookings/movie/shows", { headers: authHeaders(token) }),
  getMovieSeats: (token, showId) =>
    request(`/bookings/movie/shows/${showId}/seats`, { headers: authHeaders(token) }),
  createMovieBooking: (token, payload) =>
    request("/bookings/movie", {
      method: "POST",
      headers: authHeaders(token),
      body: payload
    }),
  listMovieBookings: (token) => request("/bookings/movie", { headers: authHeaders(token) }),
  // Location and movie search endpoints
  getStates: () => request("/bookings/locations/states"),
  getCities: () => request("/bookings/locations/cities"),
  getCitiesByState: (state) => request(`/bookings/locations/${state}/cities`),
  getMoviesByCity: (city) => request(`/bookings/movies/by-city/${city}`),
  getMoviesByState: (state) => request(`/bookings/movies/by-state/${state}`),
  searchMovies: (params) => {
    const query = new URLSearchParams(params).toString();
    return request(`/bookings/movie/search?${query}`);
  },
  createPayment: (token, payload) =>
    request("/payments", {
      method: "POST",
      headers: authHeaders(token),
      body: payload
    }),
  listPayments: (token) => request("/payments", { headers: authHeaders(token) }),
  getProfile: (token) => request("/profile", { headers: authHeaders(token) }),
  updateProfile: (token, payload) =>
    request("/profile", {
      method: "PUT",
      headers: authHeaders(token),
      body: payload
    })
};
