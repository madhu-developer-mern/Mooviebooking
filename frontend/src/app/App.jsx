import { useEffect, useMemo, useState } from "react";
import { api } from "../services/api";
import { fixedBannerSlides } from "../data/banners";
import { initialBusForm, initialRailwayForm } from "../data/forms";
import { recommendedPosterMovies } from "../data/recommendedMovies";
import { eventTiles, premiereTiles, topNavLeft, topNavRight } from "../data/uiData";
import { formatDateTime, money } from "../utils/formatters";

function toLocalDateKey(value) {
  const date = new Date(value);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function buildDateOptions(days = 5) {
  const options = [];
  const now = new Date();
  for (let i = 0; i < days; i += 1) {
    const date = new Date(now);
    date.setDate(now.getDate() + i);
    options.push({
      key: toLocalDateKey(date),
      day: date.toLocaleDateString([], { weekday: "short" }).toUpperCase(),
      date: String(date.getDate()).padStart(2, "0"),
      month: date.toLocaleDateString([], { month: "short" }).toUpperCase(),
    });
  }
  return options;
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("booking_token") || "");
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem("booking_user");
    return raw ? JSON.parse(raw) : null;
  });

  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [authModalOpen, setAuthModalOpen] = useState(false);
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
  const [activeBannerIndex, setActiveBannerIndex] = useState(0);
  const [isBannerPaused, setIsBannerPaused] = useState(false);
  const [recommendedIndex, setRecommendedIndex] = useState(0);
  const [showAllRecommended, setShowAllRecommended] = useState(false);
  const [selectedTicketDate, setSelectedTicketDate] = useState(() => toLocalDateKey(new Date()));
  const [viewportWidth, setViewportWidth] = useState(() => window.innerWidth);
  const [realtimeStatus, setRealtimeStatus] = useState("Offline");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const withSession = (payload) => {
    setToken(payload.access_token);
    setUser(payload.user);
    setAuthModalOpen(false);
    localStorage.setItem("booking_token", payload.access_token);
    localStorage.setItem("booking_user", JSON.stringify(payload.user));
  };

  const logout = () => {
    setToken("");
    setUser(null);
    setDashboard(null);
    setRailwayBookings([]);
    setBusBookings([]);
    setMovieBookings([]);
    setPayments([]);
    setProfileForm({ name: "", phone: "" });
    localStorage.removeItem("booking_token");
    localStorage.removeItem("booking_user");
  };

  const openAuthModal = (mode = "login") => {
    setAuthMode(mode);
    setAuthModalOpen(true);
    setError("");
    setNotice("");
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

  const loadGuestData = async () => {
    const showsResponse = await api.listMovieShows();
    setMovieShows(showsResponse);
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
    if (token) {
      refreshCoreData(token).catch((err) => {
        setError(err.message);
        logout();
      });
      return;
    }

    loadGuestData().catch((err) => setError(err.message));
  }, [token]);

  useEffect(() => {
    if (!selectedShowId) return;
    loadMovieSeats(selectedShowId, token).catch((err) => setError(err.message));
  }, [selectedShowId, token]);

  useEffect(() => {
    if (!selectedShowId) return undefined;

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
        loadMovieSeats(selectedShowId, token).catch(() => null);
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
  }, [selectedShowId, token]);

  const groupedSeats = useMemo(() => {
    return showSeats.reduce((rows, seat) => {
      if (!rows[seat.row_label]) rows[seat.row_label] = [];
      rows[seat.row_label].push(seat);
      return rows;
    }, {});
  }, [showSeats]);

  const selectedShow = movieShows.find((show) => show.id === selectedShowId) || null;
  const seatTotal = selectedSeatNumbers.length * Number(selectedShow?.price || 0);
  const ticketDateOptions = useMemo(() => buildDateOptions(5), []);
  const dateFilteredShows = useMemo(
    () => movieShows.filter((show) => toLocalDateKey(show.show_time) === selectedTicketDate),
    [movieShows, selectedTicketDate]
  );
  const showsForTicketPage = dateFilteredShows.length > 0 ? dateFilteredShows : movieShows;

  const theaterShowGroups = useMemo(() => {
    const grouped = new Map();
    showsForTicketPage.forEach((show) => {
      const key = `${show.theater}|${show.city}`;
      const current = grouped.get(key) || {
        theater: show.theater,
        city: show.city,
        movie: show.movie,
        language: show.language,
        shows: [],
      };
      current.shows.push(show);
      grouped.set(key, current);
    });

    return Array.from(grouped.values())
      .map((entry) => ({
        ...entry,
        shows: entry.shows
          .slice()
          .sort((a, b) => new Date(a.show_time) - new Date(b.show_time)),
      }))
      .sort((a, b) => a.theater.localeCompare(b.theater));
  }, [showsForTicketPage]);

  const ticketMovieName =
    selectedShow?.movie || theaterShowGroups[0]?.movie || "Rakkasapuradol";

  useEffect(() => {
    const handleResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const recommendedVisibleCount = viewportWidth <= 640 ? 2 : viewportWidth <= 900 ? 3 : viewportWidth <= 1100 ? 4 : 5;
  const maxRecommendedIndex = Math.max(0, recommendedPosterMovies.length - recommendedVisibleCount);

  useEffect(() => {
    if (recommendedIndex > maxRecommendedIndex) {
      setRecommendedIndex(maxRecommendedIndex);
    }
  }, [recommendedIndex, maxRecommendedIndex]);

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

  const heroSlides = fixedBannerSlides;

  useEffect(() => {
    if (heroSlides.length <= 1 || isBannerPaused) return undefined;

    const timer = setInterval(() => {
      setActiveBannerIndex((current) => (current + 1) % heroSlides.length);
    }, 3500);

    return () => clearInterval(timer);
  }, [heroSlides.length, isBannerPaused]);

  useEffect(() => {
    if (activeBannerIndex >= heroSlides.length) {
      setActiveBannerIndex(0);
    }
  }, [activeBannerIndex, heroSlides.length]);

  const goToBanner = (index) => {
    setActiveBannerIndex(index);
  };

  const showPrevBanner = () => {
    setActiveBannerIndex((current) => (current - 1 + heroSlides.length) % heroSlides.length);
  };

  const showNextBanner = () => {
    setActiveBannerIndex((current) => (current + 1) % heroSlides.length);
  };

  const focusServiceHub = () => {
    const target = document.getElementById("serviceHub");
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const ensureSignedIn = (mode = "login") => {
    if (token) return true;
    openAuthModal(mode);
    setNotice("Please sign in to continue.");
    return false;
  };

  const showNextRecommended = () => {
    setRecommendedIndex((current) => (current >= maxRecommendedIndex ? 0 : current + 1));
  };

  const viewAllRecommended = () => {
    setShowAllRecommended((current) => !current);
  };

  const handleShowSelect = (showId) => {
    setSelectedShowId(showId);
    if (!ensureSignedIn("login")) return;
    setServiceTab("movie");
    focusServiceHub();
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
    if (!ensureSignedIn("login")) return;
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
    if (!ensureSignedIn("login")) return;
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
    if (!ensureSignedIn("login")) return;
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
    if (!ensureSignedIn("login")) return;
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
    if (!ensureSignedIn("login")) return;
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

  const isLoggedIn = Boolean(token);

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
            {isLoggedIn ? (
              <>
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
              </>
            ) : (
              <>
                <button className="ghost-btn auth-entry-btn" type="button" onClick={() => openAuthModal("register")}>
                  Register
                </button>
                <button className="signout-btn auth-entry-btn" type="button" onClick={() => openAuthModal("login")}>
                  Sign In
                </button>
              </>
            )}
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

        <section
          className="banner-carousel-wrap"
          onMouseEnter={() => setIsBannerPaused(true)}
          onMouseLeave={() => setIsBannerPaused(false)}
        >
          <div className="banner-carousel">
            <div
              className="banner-track"
              style={{ transform: `translateX(-${activeBannerIndex * 100}%)` }}
            >
              {heroSlides.map((item, index) => (
                <article key={item.id} className="banner-slide">
                  {item.image ? (
                    <img src={item.image} alt={`${item.title} ${index + 1}`} loading={index === 0 ? "eager" : "lazy"} />
                  ) : (
                    <div className="banner-slide-fallback" />
                  )}
                  <div className="banner-content">
                    <span>{item.tag}</span>
                    <h2>{item.title}</h2>
                    <p>{item.subtitle}</p>
                  </div>
                </article>
              ))}
            </div>
            {heroSlides.length > 1 && (
              <>
                <button
                  type="button"
                  className="banner-arrow prev"
                  onClick={showPrevBanner}
                  aria-label="Previous slide"
                >
                  &lt;
                </button>
                <button
                  type="button"
                  className="banner-arrow next"
                  onClick={showNextBanner}
                  aria-label="Next slide"
                >
                  &gt;
                </button>
              </>
            )}
          </div>
          {heroSlides.length > 1 && (
            <div className="banner-dots">
              {heroSlides.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  className={index === activeBannerIndex ? "active" : ""}
                  aria-label={`Go to slide ${index + 1}`}
                  onClick={() => goToBanner(index)}
                />
              ))}
            </div>
          )}
        </section>

        <section className="section-block">
          <div className="section-head">
            <h2>Recommended Movies</h2>
            <div className="section-head-actions">
              <small>{recommendedPosterMovies.length} titles</small>
              <button type="button" className="view-all-btn" onClick={viewAllRecommended}>
                {showAllRecommended ? "View Less" : "View All"}
              </button>
            </div>
          </div>
          {showAllRecommended ? (
            <div className="recommended-all-grid">
              {recommendedPosterMovies.map((movie) => (
                <article key={movie.id} className="recommended-poster-card">
                  <img src={movie.image} alt={movie.title} loading="lazy" />
                  <h3>{movie.title}</h3>
                </article>
              ))}
            </div>
          ) : (
            <div className="recommended-carousel" style={{ "--visible": recommendedVisibleCount }}>
              <div className="recommended-viewport">
                <div
                  className="recommended-track"
                  style={{ transform: `translateX(-${(recommendedIndex * 100) / recommendedVisibleCount}%)` }}
                >
                  {recommendedPosterMovies.map((movie) => (
                    <article key={movie.id} className="recommended-poster-item">
                      <div className="recommended-poster-card">
                        <img src={movie.image} alt={movie.title} loading="lazy" />
                        <h3>{movie.title}</h3>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
              {recommendedPosterMovies.length > recommendedVisibleCount && (
                <button type="button" className="recommended-next-btn" aria-label="Next recommended movie" onClick={showNextRecommended}>
                  &gt;
                </button>
              )}
            </div>
          )}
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

        <section className="ticket-picker section-block">
          <div className="ticket-head">
            <div>
              <h2>{ticketMovieName}</h2>
              <p>Bengaluru • {showsForTicketPage.length} shows • Seat sync: {realtimeStatus}</p>
            </div>
            <button
              type="button"
              className="ticket-head-cta"
              onClick={() => {
                if (!ensureSignedIn("login")) return;
                setServiceTab("movie");
                focusServiceHub();
              }}
            >
              Open Seat Layout
            </button>
          </div>

          <div className="ticket-date-strip">
            {ticketDateOptions.map((day) => (
              <button
                key={day.key}
                type="button"
                className={`ticket-date-chip ${selectedTicketDate === day.key ? "active" : ""}`}
                onClick={() => setSelectedTicketDate(day.key)}
              >
                <span>{day.day}</span>
                <strong>{day.date}</strong>
                <small>{day.month}</small>
              </button>
            ))}
          </div>

          <div className="ticket-filter-row">
            {["Kannada", "2D", "M-Ticket", "Food & Beverage"].map((chip) => (
              <span key={chip} className="ticket-filter-chip">{chip}</span>
            ))}
          </div>

          <div className="ticket-theater-list">
            {theaterShowGroups.length === 0 ? (
              <p className="ticket-empty">No shows available for the selected date.</p>
            ) : (
              theaterShowGroups.map((entry) => (
                <article className="theater-card" key={`${entry.theater}-${entry.city}`}>
                  <div className="theater-card-head">
                    <h3>{entry.theater}</h3>
                    <p>{entry.city} • {entry.language || "2D"}</p>
                  </div>
                  <div className="showtime-pill-row">
                    {entry.shows.map((show) => (
                      <button
                        key={show.id}
                        type="button"
                        className={`showtime-pill ${selectedShowId === show.id ? "active" : ""}`}
                        onClick={() => handleShowSelect(show.id)}
                      >
                        <span>{new Date(show.show_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                        <small>{money(show.price)} • {show.available_seats} left</small>
                      </button>
                    ))}
                  </div>
                </article>
              ))
            )}
          </div>
        </section>

        {isLoggedIn ? (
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
        ) : (
          <section id="serviceHub" className="service-hub guest-service-hub">
            <div className="service-head">
              <h2>Ready To Book?</h2>
              <small>Create your account to unlock tickets and payments</small>
            </div>
            <p className="guest-message">
              Browse shows and banners on the home page. Sign in when you are ready to reserve seats, pay, and manage bookings.
            </p>
            <div className="guest-actions">
              <button type="button" className="ghost-btn auth-entry-btn" onClick={() => openAuthModal("register")}>
                Create Account
              </button>
              <button type="button" className="signout-btn auth-entry-btn" onClick={() => openAuthModal("login")}>
                Sign In
              </button>
            </div>
          </section>
        )}
      </main>

      {authModalOpen && (
        <div className="auth-modal-backdrop" onClick={() => setAuthModalOpen(false)}>
          <div className="auth-modal" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              className="auth-modal-close"
              aria-label="Close auth popup"
              onClick={() => setAuthModalOpen(false)}
            >
              x
            </button>
            <div className="auth-modal-hero">
              <h2>MoovieShow Access</h2>
              <p>Secure booking for movies, buses, trains and payments.</p>
            </div>
            <div className="auth-modal-body">
              <div className="auth-modal-tabs">
                <button
                  className={authMode === "login" ? "active" : ""}
                  type="button"
                  onClick={() => setAuthMode("login")}
                >
                  Sign In
                </button>
                <button
                  className={authMode === "register" ? "active" : ""}
                  type="button"
                  onClick={() => setAuthMode("register")}
                >
                  Register
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="auth-modal-form">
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
                  {loading ? "Please wait..." : authMode === "register" ? "Create Account" : "Continue"}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


