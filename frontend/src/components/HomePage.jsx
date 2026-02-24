import { useEffect, useState } from "react";
import { api } from "../services/api";
import { LocationSelector } from "./LocationSelector";
import { popularCities } from "../data/locations";
import { bannerImages, offerImages, cityImages, genreImages } from "../data/images";

export function HomePage({ user, token, onSelectMovie, onNavigateToService }) {
  const [selectedCity, setSelectedCity] = useState("Bengaluru");
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [category, setCategory] = useState("all");
  const [currentBannerIndex, setCurrentBannerIndex] = useState(0);

  // Fetch movies for selected city
  useEffect(() => {
    const fetchMovies = async () => {
      if (!selectedCity) return;
      setLoading(true);
      try {
        const response = await api.getMoviesByCity(selectedCity);
        const allMovies = response.movies.flatMap((m) => [
          {
            ...m,
            category: "now-showing",
            shows: m.shows || [],
          },
        ]);
        setMovies(allMovies);
      } catch (error) {
        console.error("Failed to fetch movies:", error);
        setMovies([]);
      } finally {
        setLoading(false);
      }
    };

    fetchMovies();
  }, [selectedCity]);

  // Auto-rotate banner
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentBannerIndex((prev) => (prev + 1) % 3);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  // Using banners from images.js
  const displayBanners = bannerImages;

  const categories = [
    { id: "all", label: "🎬 All Movies", icon: "all" },
    { id: "now-showing", label: "🎞️ Now Showing", icon: "now" },
    { id: "coming-soon", label: "🎥 Coming Soon", icon: "coming" },
    { id: "premium", label: "👑 Premium", icon: "premium" },
  ];

  return (
    <div className="home-page">
      {/* Top Navigation with Location Selector */}
      <LocationSelector selectedCity={selectedCity} onCitySelect={setSelectedCity} />

      {/* Main Banner Carousel */}
      <div className="banner-carousel">
        <div className="banner-container">
          <div
            className="banner-slide active"
            style={{
              backgroundImage: `url('${displayBanners[currentBannerIndex].image}')`,
            }}
          >
            <div className="banner-overlay" />
            <div className="banner-content-home">
              <h1>{displayBanners[currentBannerIndex].title}</h1>
              <p>{displayBanners[currentBannerIndex].subtitle}</p>
              <button
                className="btn-book-now"
                onClick={() => onNavigateToService("movie")}
              >
                Book Tickets Now →
              </button>
            </div>
          </div>

          {/* Banner Navigation */}
          <div className="banner-dots">
            {displayBanners.map((_, index) => (
              <button
                key={index}
                className={`dot ${index === currentBannerIndex ? "active" : ""}`}
                onClick={() => setCurrentBannerIndex(index)}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Quick Search Information Bar */}
      <div className="quick-info-bar">
        <div className="container">
          <div className="info-items">
            <div className="info-item">
              <span className="icon">📍</span>
              <div>
                <p className="label">Currently in</p>
                <p className="value">{selectedCity}</p>
              </div>
            </div>
            <div className="info-item">
              <span className="icon">🎬</span>
              <div>
                <p className="label">Movies Available</p>
                <p className="value">{movies.length} Shows</p>
              </div>
            </div>
            <div className="info-item">
              <span className="icon">⭐</span>
              <div>
                <p className="label">User Rating</p>
                <p className="value">4.5/5</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Category Filter */}
      <div className="home-container">
        <div className="categories-filter">
          <div className="categories-scroll">
            {categories.map((cat) => (
              <button
                key={cat.id}
                className={`category-btn ${category === cat.id ? "active" : ""}`}
                onClick={() => setCategory(cat.id)}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        {/* Movies Grid */}
        {loading ? (
          <div className="loading-container">
            <div className="spinner" />
            <p>Loading movies in {selectedCity}...</p>
          </div>
        ) : movies.length === 0 ? (
          <div className="no-movies">
            <p>🎭 No movies available in {selectedCity} at the moment</p>
            <p>Check another city or try later</p>
          </div>
        ) : (
          <div className="movies-section">
            {movies.map((movie) => (
              <div key={movie.movie_title} className="movie-section">
                <h3 className="section-title">{movie.movie_title}</h3>
                <div className="movies-horizontal-scroll">
                  {movie.shows && movie.shows.length > 0 ? (
                    movie.shows.map((show) => (
                      <div
                        key={show._id}
                        className="movie-card-home"
                        onClick={() => onSelectMovie(show)}
                      >
                        <div className="movie-card-image">
                          <img
                            src={movie.movie_poster}
                            alt={movie.movie_title}
                            onError={(e) => {
                              e.target.src = "https://via.placeholder.com/150x225?text=" + movie.movie_title;
                            }}
                          />
                          <div className="movie-overlay">
                            <button className="btn-book-card">Book Tickets</button>
                          </div>
                        </div>

                        <div className="movie-card-info">
                          <p className="theater-name">{show.theater_name}</p>
                          <p className="show-time">
                            {new Date(show.show_time).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </p>
                          <p className="price">₹{show.price}</p>
                          <p className={`availability ${show.available_seats > 0 ? "available" : "sold-out"}`}>
                            {show.available_seats > 0
                              ? `${show.available_seats} seats`
                              : "Sold Out"}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="no-shows">
                      <p>No shows available</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Featured Section */}
        <div className="featured-section">
          <h3>Featured Offers</h3>
          <div className="offers-grid">
            {offerImages.map((offer, index) => (
              <div key={index} className="offer-card" style={{ background: offer.gradient }}>
                <div className="offer-icon">{offer.icon}</div>
                <h4>{offer.title}</h4>
                <p>{offer.description}</p>
                <span className="offer-code">{offer.code}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Popular Cities Section */}
        <div className="popular-cities-section">
          <h3>Browse by City</h3>
          <div className="cities-grid">
            {cityImages.map((city) => (
              <button
                key={city.name}
                className={`city-card ${selectedCity === city.name ? "active" : ""}`}
                onClick={() => setSelectedCity(city.name)}
                style={{ backgroundImage: `url('${city.image}')` }}
              >
                <div className="city-overlay" />
                <div className="city-info">
                  <span className="city-emoji">{city.emoji}</span>
                  <p className="city-name">{city.name}</p>
                  <small>{city.state}</small>
                  <div className="city-stats">
                    <span>{city.theaters} Theaters</span>
                    <span>{city.shows} Shows</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
