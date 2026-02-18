import { useEffect, useMemo, useState } from "react";
import { api } from "./api";

const today = new Date().toISOString().slice(0, 10);

const topNavLeft = ["Movies", "Stream", "Events", "Plays", "Sports", "Activities"];
const topNavRight = ["ListYourShow", "Corporates", "Offers", "Gift Cards"];

const bannerSlides = [
  { title: "Weekend Blockbusters", subtitle: "Book seats before they fill out", tag: "Movies" },
  { title: "Live Events Carnival", subtitle: "Comedy, concerts and fan zones", tag: "Events" },
  { title: "Premiere Nights", subtitle: "Fresh digital premieres every Friday", tag: "Premieres" }
];

const eventTiles = [
  "Music Shows",
  "Stand-up Comedy",
  "Kids Carnival",
  "Art Workshops",
  "Food Festivals",
  "Gaming Arenas"
];

const premiereTiles = [
  { name: "Indie Spotlight", language: "English" },
  { name: "Saturday Thrillers", language: "Hindi" },
  { name: "Stage to Screen", language: "Telugu" },
  { name: "Classic Rewinds", language: "Multi Language" }
];

const initialRailwayForm = {
  from_city: "Bengaluru",
  to_city: "Hyderabad",
  travel_date: today,
  seat_class: "Sleeper",
  seats: 1
};

const initialBusForm = {
  operator: "Orange Travels",
  from_city: "Bengaluru",
  to_city: "Mysuru",
  travel_date: today,
  seats: 1
};

const posterGradients = [
  "linear-gradient(160deg, #ff7a59, #ff3d6e)",
  "linear-gradient(160deg, #6a11cb, #2575fc)",
  "linear-gradient(160deg, #2bc0e4, #eaecc6)",
  "linear-gradient(160deg, #ff9966, #ff5e62)",
  "linear-gradient(160deg, #5f2c82, #49a09d)",
  "linear-gradient(160deg, #f7971e, #ffd200)"
];

function formatDateTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
}

function money(value) {
  return `Rs ${Number(value || 0).toFixed(2)}`;
}

function posterStyle(seed) {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash + seed.charCodeAt(i)) % posterGradients.length;
  }
  return { background: posterGradients[hash] };
}

function posterInitials(title) {
  const words = title.split(" ").filter(Boolean);
  if (words.length === 0) return "MV";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("booking_token") || "");
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem("booking_user");
    return raw ? JSON.parse(raw) : null;
  });

  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [serviceTab, setServiceTab] = useState("movie");
  const [dashboard, setDashboard] = useState(null);
  const [movieShows, setMovieShows] = useState([]);
  const [movieBookings, setMovieBookings] = useState([]);
  const [selectedShowId, setSelectedShowId] = useState("");
  const [showDetails, setShowDetails] = useState(null);
  const [showSeats, setShowSeats] = useState([]);
  const [selectedSeatNumbers, setSelectedSeatNumbers] = useState([]);
  const [railwayForm, setRailwayForm] = useState(initialRailwayForm);
  const [busForm, setBusForm] = useState(initialBusForm);
  const [railwayBookings, setRailwayBookings] = useState([]);
  const [busBookings, setBusBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [paymentForm, setPaymentForm] = useState({ bookingChoice: "", method: "UPI" });
  const [profileForm, setProfileForm] = useState({ name: "", phone: "" });
  const [realtimeStatus, setRealtimeStatus] = useState("Offline");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const withSession = (payload) => {
    setToken(payload.access_token);
    setUser(payload.user);
    localStorage.setItem("booking_token", payload.access_token);
    localStorage.setItem("booking_user", JSON.stringify(payload.user));
  };

  const logout = () => {
    setToken("");
    setUser(null);
    setDashboard(null);
    localStorage.removeItem("booking_token");
    localStorage.removeItem("booking_user");
  };

  const refreshCoreData = async (sessionToken = token) => {
    const [
      dashboardResponse,
      railwayResponse,
      busResponse,
      movieResponse,
      showsResponse,
      paymentsResponse,
      profileResponse
    ] = await Promise.all([
      api.getDashboard(sessionToken),
      api.listRailwayBookings(sessionToken),
      api.listBusBookings(sessionToken),
      api.listMovieBookings(sessionToken),
      api.listMovieShows(sessionToken),
      api.listPayments(sessionToken),
      api.getProfile(sessionToken)
    ]);

    setDashboard(dashboardResponse);
    setRailwayBookings(railwayResponse);
    setBusBookings(busResponse);
    setMovieBookings(movieResponse);
    setMovieShows(showsResponse);
    setPayments(paymentsResponse);
    setProfileForm({
      name: profileResponse.name || "",
      phone: profileResponse.phone || ""
    });

    if (!selectedShowId && showsResponse.length > 0) {
      setSelectedShowId(showsResponse[0].id);
    }
  };

  const loadMovieSeats = async (showId = selectedShowId, sessionToken = token) => {
    if (!showId) return;
    const data = await api.getMovieSeats(sessionToken, showId);
    setShowDetails(data.show || null);
    setShowSeats(data.seats || []);
    setSelectedSeatNumbers((prev) =>
      prev.filter((seatNo) =>
        (data.seats || []).some((seat) => seat.seat_no === seatNo && seat.status === "available")
      )
    );
  };

  useEffect(() => {
    if (!token) return;
    refreshCoreData().catch((err) => {
      setError(err.message);
      logout();
    });
  }, [token]);

  useEffect(() => {
    if (!token || !selectedShowId) return;
    loadMovieSeats().catch((err) => setError(err.message));
  }, [token, selectedShowId]);

  useEffect(() => {
    if (!token || !selectedShowId) return undefined;

    const ws = new WebSocket(`${api.wsBase}/bookings/ws/movie/${selectedShowId}`);
    let pingTimer;

    ws.onopen = () => {
      setRealtimeStatus("Live");
      pingTimer = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) ws.send("ping");
      }, 15000);
    };

    ws.onmessage = (event) => {
      const payload = JSON.parse(event.data);
      if (payload.event === "seats_updated") {
        loadMovieSeats(selectedShowId).catch(() => null);
        api.listMovieShows(token).then(setMovieShows).catch(() => null);
      }
    };

    ws.onclose = () => {
      setRealtimeStatus("Disconnected");
      if (pingTimer) clearInterval(pingTimer);
    };

    ws.onerror = () => {
      setRealtimeStatus("Error");
    };

    return () => {
      if (pingTimer) clearInterval(pingTimer);
      ws.close();
    };
  }, [token, selectedShowId]);

  const groupedSeats = useMemo(() => {
    return showSeats.reduce((rows, seat) => {
      if (!rows[seat.row_label]) rows[seat.row_label] = [];
      rows[seat.row_label].push(seat);
      return rows;
    }, {});
  }, [showSeats]);

  const selectedShow = movieShows.find((show) => show.id === selectedShowId) || null;
  const seatTotal = selectedSeatNumbers.length * Number(selectedShow?.price || 0);

  const recommendedMovies = useMemo(() => {
    const uniqueByMovie = new Map();
    movieShows.forEach((show) => {
      if (!uniqueByMovie.has(show.movie)) uniqueByMovie.set(show.movie, show);
    });
    return Array.from(uniqueByMovie.values());
  }, [movieShows]);

  const showtimesByMovie = useMemo(() => {
    const grouped = new Map();
    movieShows.forEach((show) => {
      const current = grouped.get(show.movie) || [];
      current.push(show);
      grouped.set(show.movie, current);
    });
    grouped.forEach((shows) => {
      shows.sort((a, b) => new Date(a.show_time) - new Date(b.show_time));
    });
    return grouped;
  }, [movieShows]);

  const unpaidOptions = useMemo(() => {
    const railway = railwayBookings
      .filter((item) => item.status !== "paid")
      .map((item) => ({
        value: `railway:${item.id}`,
        label: `Railway ${item.from_city} to ${item.to_city} (${money(item.amount)})`
      }));

    const bus = busBookings
      .filter((item) => item.status !== "paid")
      .map((item) => ({
        value: `bus:${item.id}`,
        label: `Bus ${item.from_city} to ${item.to_city} (${money(item.amount)})`
      }));

    const movie = movieBookings
      .filter((item) => item.status !== "paid")
      .map((item) => ({
        value: `movie:${item.id}`,
        label: `Movie ${item.movie} (${money(item.amount)})`
      }));

    return [...railway, ...bus, ...movie];
  }, [railwayBookings, busBookings, movieBookings]);

  const focusServiceHub = () => {
    const target = document.getElementById("serviceHub");
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleMovieFocus = (movieName) => {
    const shows = (showtimesByMovie.get(movieName) || []).slice().sort((a, b) => new Date(a.show_time) - new Date(b.show_time));
    if (shows.length > 0) {
      setSelectedShowId(shows[0].id);
      setServiceTab("movie");
      focusServiceHub();
    }
  };

  const handleAuthSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const payload =
        authMode === "register"
          ? await api.register(authForm)
          : await api.login({ email: authForm.email, password: authForm.password });
      withSession(payload);
      setAuthForm({ name: "", email: "", password: "" });
      setNotice(authMode === "register" ? "Registration successful." : "Welcome back.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSeatToggle = (seat) => {
    if (seat.status !== "available") return;
    setSelectedSeatNumbers((prev) =>
      prev.includes(seat.seat_no)
        ? prev.filter((seatNo) => seatNo !== seat.seat_no)
        : [...prev, seat.seat_no]
    );
  };

  const handleMovieBooking = async () => {
    if (!selectedShowId || selectedSeatNumbers.length === 0) {
      setError("Select at least one seat.");
      return;
    }
    setLoading(true);
    setError("");
    setNotice("");
    try {
      await api.createMovieBooking(token, {
        show_id: selectedShowId,
        seat_numbers: selectedSeatNumbers
      });
      setNotice("Movie tickets booked.");
      setSelectedSeatNumbers([]);
      const [bookings, shows] = await Promise.all([
        api.listMovieBookings(token),
        api.listMovieShows(token)
      ]);
      setMovieBookings(bookings);
      setMovieShows(shows);
      await loadMovieSeats(selectedShowId, token);
      setDashboard(await api.getDashboard(token));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRailwayBooking = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");
    try {
      await api.createRailwayBooking(token, { ...railwayForm, seats: Number(railwayForm.seats) });
      setNotice("Railway booking created.");
      setRailwayForm(initialRailwayForm);
      setRailwayBookings(await api.listRailwayBookings(token));
      setDashboard(await api.getDashboard(token));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBusBooking = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");
    try {
      await api.createBusBooking(token, { ...busForm, seats: Number(busForm.seats) });
      setNotice("Bus booking created.");
      setBusForm(initialBusForm);
      setBusBookings(await api.listBusBookings(token));
      setDashboard(await api.getDashboard(token));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async (event) => {
    event.preventDefault();
    if (!paymentForm.bookingChoice) {
      setError("Select a booking to pay.");
      return;
    }
    const [bookingType, bookingId] = paymentForm.bookingChoice.split(":");
    setLoading(true);
    setError("");
    setNotice("");
    try {
      await api.createPayment(token, {
        booking_type: bookingType,
        booking_id: bookingId,
        method: paymentForm.method
      });
      setNotice("Payment successful.");
      setPaymentForm({ bookingChoice: "", method: "UPI" });
      await refreshCoreData(token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleProfileSave = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const updated = await api.updateProfile(token, profileForm);
      setUser(updated);
      localStorage.setItem("booking_user", JSON.stringify(updated));
      setNotice("Profile updated.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="auth-shell">
        <div className="auth-hero">
          <h1>MoovieShow</h1>
          <p>Book movies, buses, trains and payments in one place.</p>
        </div>
        <div className="auth-card">
          <div className="auth-switch">
            <button
              className={authMode === "login" ? "active" : ""}
              type="button"
              onClick={() => setAuthMode("login")}
            >
              Login
            </button>
            <button
              className={authMode === "register" ? "active" : ""}
              type="button"
              onClick={() => setAuthMode("register")}
            >
              Register
            </button>
          </div>
          <form onSubmit={handleAuthSubmit} className="auth-form">
            {authMode === "register" && (
              <input
                placeholder="Full Name"
                value={authForm.name}
                onChange={(event) => setAuthForm({ ...authForm, name: event.target.value })}
                required
              />
            )}
            <input
              type="email"
              placeholder="Email"
              value={authForm.email}
              onChange={(event) => setAuthForm({ ...authForm, email: event.target.value })}
              required
            />
            <input
              type="password"
              placeholder="Password"
              value={authForm.password}
              onChange={(event) => setAuthForm({ ...authForm, password: event.target.value })}
              required
              minLength={6}
            />
            <button type="submit" disabled={loading}>
              {loading ? "Please wait..." : authMode === "register" ? "Create Account" : "Sign In"}
            </button>
          </form>
          {error && <p className="flash error">{error}</p>}
          {notice && <p className="flash notice">{notice}</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="bms-page">
      <header className="bms-header">
        <div className="container header-main-row">
          <div className="brand">
            <span className="brand-badge">M</span>
            <div>
              <strong>MoovieShow</strong>
              <small>Inspired home experience</small>
            </div>
          </div>
          <div className="search-wrap">
            <input placeholder="Search for Movies, Events, Plays, Sports and Activities" />
          </div>
          <div className="header-right">
            <button className="city-btn" type="button">Bengaluru</button>
            <button
              className="ghost-btn"
              type="button"
              onClick={() => {
                setServiceTab("profile");
                focusServiceHub();
              }}
            >
              Profile
            </button>
            <button className="signout-btn" onClick={logout} type="button">Sign Out</button>
          </div>
        </div>
        <div className="nav-row">
          <div className="container nav-row-inner">
            <div className="nav-links">
              {topNavLeft.map((item) => (
                <button key={item} type="button">{item}</button>
              ))}
            </div>
            <div className="nav-links secondary">
              {topNavRight.map((item) => (
                <button key={item} type="button">{item}</button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <main className="container page-body">
        {error && <p className="flash error">{error}</p>}
        {notice && <p className="flash notice">{notice}</p>}

        <section className="banner-row">
          {bannerSlides.map((item) => (
            <article key={item.title} className="banner-card">
              <span>{item.tag}</span>
              <h2>{item.title}</h2>
              <p>{item.subtitle}</p>
            </article>
          ))}
        </section>

        <section className="section-block">
          <div className="section-head">
            <h2>Recommended Movies</h2>
            <small>{movieShows.length} active shows</small>
          </div>
          <div className="movie-grid">
            {recommendedMovies.map((movie) => {
              const shows = showtimesByMovie.get(movie.movie) || [];
              return (
                <article key={movie.movie} className="movie-card">
                  <div className="poster" style={posterStyle(movie.movie)}>
                    <span>{posterInitials(movie.movie)}</span>
                  </div>
                  <div className="movie-meta">
                    <p className="rating">8.{(movie.movie.length % 5) + 1}/10</p>
                    <h3>{movie.movie}</h3>
                    <p>{movie.language} - {shows.length} shows</p>
                    <div className="showtime-row">
                      {shows.slice(0, 3).map((show) => (
                        <span key={show.id}>{new Date(show.show_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                      ))}
                    </div>
                    <button type="button" onClick={() => handleMovieFocus(movie.movie)}>
                      Book Tickets
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="section-block">
          <div className="section-head">
            <h2>The Best Of Live Events</h2>
            <small>Handpicked for Bengaluru</small>
          </div>
          <div className="event-row">
            {eventTiles.map((eventName) => (
              <article key={eventName} className="event-tile">
                <div />
                <p>{eventName}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="premiere-wrap">
          <div className="section-head">
            <h2>Premieres</h2>
            <small>Brand-new releases every week</small>
          </div>
          <div className="premiere-grid">
            {premiereTiles.map((item) => (
              <article key={item.name} className="premiere-card">
                <div className="premiere-thumb" />
                <h3>{item.name}</h3>
                <p>{item.language}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section-block">
          <div className="section-head">
            <h2>Now Showing In Bengaluru</h2>
            <small>Seat sync: {realtimeStatus}</small>
          </div>
          <div className="show-grid">
            {movieShows.map((show) => (
              <article className="show-card" key={show.id}>
                <h3>{show.movie}</h3>
                <p>{show.theater}</p>
                <p>{formatDateTime(show.show_time)}</p>
                <p>{money(show.price)} - Seats left: {show.available_seats}</p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedShowId(show.id);
                    setServiceTab("movie");
                    focusServiceHub();
                  }}
                >
                  Select Seats
                </button>
              </article>
            ))}
          </div>
        </section>

        <section id="serviceHub" className="service-hub">
          <div className="service-head">
            <h2>Service Hub</h2>
            <small>Movie, railway, bus, payments, profile</small>
          </div>
          <div className="service-tabs">
            <button className={serviceTab === "movie" ? "active" : ""} type="button" onClick={() => setServiceTab("movie")}>Movie</button>
            <button className={serviceTab === "railway" ? "active" : ""} type="button" onClick={() => setServiceTab("railway")}>Railway</button>
            <button className={serviceTab === "bus" ? "active" : ""} type="button" onClick={() => setServiceTab("bus")}>Bus</button>
            <button className={serviceTab === "payments" ? "active" : ""} type="button" onClick={() => setServiceTab("payments")}>Payments</button>
            <button className={serviceTab === "profile" ? "active" : ""} type="button" onClick={() => setServiceTab("profile")}>Profile</button>
          </div>

          <div className="service-content">
            {serviceTab === "movie" && (
              <div className="movie-service">
                <div className="inline-form">
                  <label htmlFor="showSelect">Select Show</label>
                  <select
                    id="showSelect"
                    value={selectedShowId}
                    onChange={(event) => setSelectedShowId(event.target.value)}
                  >
                    {movieShows.map((show) => (
                      <option key={show.id} value={show.id}>
                        {show.movie} - {show.theater} - {new Date(show.show_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedShow && (
                  <>
                    <p className="show-title">
                      {selectedShow.movie} at {selectedShow.theater} ({formatDateTime(selectedShow.show_time)})
                    </p>
                    <div className="seat-layout">
                      {Object.keys(groupedSeats)
                        .sort()
                        .map((row) => (
                          <div key={row} className="seat-row">
                            <span>{row}</span>
                            {groupedSeats[row].map((seat) => {
                              const selected = selectedSeatNumbers.includes(seat.seat_no);
                              const blocked = seat.status !== "available";
                              return (
                                <button
                                  key={seat.id}
                                  type="button"
                                  disabled={blocked}
                                  className={`seat-btn ${blocked ? "blocked" : ""} ${selected ? "selected" : ""}`}
                                  onClick={() => handleSeatToggle(seat)}
                                >
                                  {seat.seat_no}
                                </button>
                              );
                            })}
                          </div>
                        ))}
                    </div>
                    <div className="booking-footer">
                      <p>Selected: {selectedSeatNumbers.join(", ") || "None"}</p>
                      <p>Total: {money(seatTotal)}</p>
                      <button type="button" disabled={loading || selectedSeatNumbers.length === 0} onClick={handleMovieBooking}>
                        Confirm Booking
                      </button>
                    </div>
                  </>
                )}

                <ul className="record-list">
                  {movieBookings.map((item) => (
                    <li key={item.id}>
                      {item.movie} - {item.theater} - {item.seat_numbers.join(", ")} - {money(item.amount)} - {item.status}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {serviceTab === "railway" && (
              <div>
                <form className="form-grid" onSubmit={handleRailwayBooking}>
                  <input value={railwayForm.from_city} onChange={(event) => setRailwayForm({ ...railwayForm, from_city: event.target.value })} required />
                  <input value={railwayForm.to_city} onChange={(event) => setRailwayForm({ ...railwayForm, to_city: event.target.value })} required />
                  <input type="date" value={railwayForm.travel_date} onChange={(event) => setRailwayForm({ ...railwayForm, travel_date: event.target.value })} required />
                  <select value={railwayForm.seat_class} onChange={(event) => setRailwayForm({ ...railwayForm, seat_class: event.target.value })}>
                    <option>Sleeper</option>
                    <option>AC3</option>
                    <option>AC2</option>
                    <option>AC1</option>
                  </select>
                  <input type="number" min="1" max="12" value={railwayForm.seats} onChange={(event) => setRailwayForm({ ...railwayForm, seats: event.target.value })} />
                  <button type="submit" disabled={loading}>Book Railway</button>
                </form>
                <ul className="record-list">
                  {railwayBookings.map((item) => (
                    <li key={item.id}>{item.pnr} - {item.from_city} to {item.to_city} - {item.travel_date} - {money(item.amount)} - {item.status}</li>
                  ))}
                </ul>
              </div>
            )}

            {serviceTab === "bus" && (
              <div>
                <form className="form-grid" onSubmit={handleBusBooking}>
                  <input value={busForm.operator} onChange={(event) => setBusForm({ ...busForm, operator: event.target.value })} required />
                  <input value={busForm.from_city} onChange={(event) => setBusForm({ ...busForm, from_city: event.target.value })} required />
                  <input value={busForm.to_city} onChange={(event) => setBusForm({ ...busForm, to_city: event.target.value })} required />
                  <input type="date" value={busForm.travel_date} onChange={(event) => setBusForm({ ...busForm, travel_date: event.target.value })} required />
                  <input type="number" min="1" max="12" value={busForm.seats} onChange={(event) => setBusForm({ ...busForm, seats: event.target.value })} />
                  <button type="submit" disabled={loading}>Book Bus</button>
                </form>
                <ul className="record-list">
                  {busBookings.map((item) => (
                    <li key={item.id}>{item.ticket_no} - {item.operator} - {item.from_city} to {item.to_city} - {money(item.amount)} - {item.status}</li>
                  ))}
                </ul>
              </div>
            )}

            {serviceTab === "payments" && (
              <div>
                <form className="form-grid" onSubmit={handlePayment}>
                  <select
                    value={paymentForm.bookingChoice}
                    onChange={(event) => setPaymentForm({ ...paymentForm, bookingChoice: event.target.value })}
                    required
                  >
                    <option value="">Select unpaid booking</option>
                    {unpaidOptions.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                  <select value={paymentForm.method} onChange={(event) => setPaymentForm({ ...paymentForm, method: event.target.value })}>
                    <option>UPI</option>
                    <option>Card</option>
                    <option>NetBanking</option>
                  </select>
                  <button type="submit" disabled={loading || unpaidOptions.length === 0}>Pay</button>
                </form>
                <ul className="record-list">
                  {payments.map((item) => (
                    <li key={item.id}>{item.transaction_ref} - {item.booking_type} - {money(item.amount)} - {item.status}</li>
                  ))}
                </ul>
              </div>
            )}

            {serviceTab === "profile" && (
              <div>
                <form className="form-grid" onSubmit={handleProfileSave}>
                  <input placeholder="Name" value={profileForm.name} onChange={(event) => setProfileForm({ ...profileForm, name: event.target.value })} />
                  <input placeholder="Phone" value={profileForm.phone} onChange={(event) => setProfileForm({ ...profileForm, phone: event.target.value })} />
                  <button type="submit" disabled={loading}>Save Profile</button>
                </form>
                <div className="profile-summary">
                  <p><strong>Email:</strong> {user?.email || "-"}</p>
                  <p><strong>Name:</strong> {profileForm.name || "-"}</p>
                  <p><strong>Phone:</strong> {profileForm.phone || "-"}</p>
                  <p><strong>Movie Bookings:</strong> {dashboard?.counts?.movie_bookings ?? 0}</p>
                  <p><strong>Payments:</strong> {dashboard?.counts?.payments ?? 0}</p>
                </div>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
