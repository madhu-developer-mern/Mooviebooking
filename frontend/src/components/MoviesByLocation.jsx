import { useEffect, useState } from "react";
import { api } from "../services/api";
import { statesData } from "../data/locations";

export function MoviesByLocation({ selectedCity, onSelectShow, token }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [movies, setMovies] = useState([]);
  const [selectedState, setSelectedState] = useState("");
  const [filteredMovies, setFilteredMovies] = useState([]);

  // Get initial states
  useEffect(() => {
    const firstState = Object.keys(statesData)[0];
    setSelectedState(firstState);
  }, []);

  // Fetch movies by city
  useEffect(() => {
    if (!selectedCity) return;
    
    const fetchMovies = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await api.get(`/bookings/movies/by-city/${selectedCity}`);
        setMovies(response.data.movies || []);
        setFilteredMovies(response.data.movies || []);
      } catch (err) {
        setError("Failed to load movies for this city");
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchMovies();
  }, [selectedCity]);

  return (
    <div className="movies-by-location">
      <div className="location-header">
        <h2>🎬 Movies in {selectedCity}</h2>
        <p className="subtitle">Select a show to book your tickets</p>
      </div>

      {error && <div className="flash error">{error}</div>}
      {loading && <div className="loading">Loading movies...</div>}

      {!loading && filteredMovies.length === 0 && (
        <div className="no-results">
          <p>No movies available in {selectedCity}</p>
        </div>
      )}

      {!loading && filteredMovies.length > 0 && (
        <div className="movies-container">
          {filteredMovies.map((movie) => (
            <div key={movie.movie_title} className="movie-card-expanded">
              <div className="movie-poster-section">
                <img
                  src={movie.movie_poster}
                  alt={movie.movie_title}
                  className="movie-poster-large"
                  onError={(e) => {
                    e.target.src = "https://via.placeholder.com/200x300?text=" + movie.movie_title;
                  }}
                />
              </div>

              <div className="movie-details-section">
                <h3 className="movie-title">{movie.movie_title}</h3>
                
                <div className="movie-meta">
                  <span className="badge genre">{movie.genre}</span>
                  <span className="badge language">{movie.language}</span>
                  <span className="badge duration">⏱️ {movie.duration}m</span>
                </div>

                <div className="shows-list">
                  <p className="shows-header">Available Shows ({movie.shows.length})</p>
                  <div className="shows-grid">
                    {movie.shows.map((show) => (
                      <div key={show._id} className="show-card">
                        <div className="show-time">
                          {new Date(show.show_time).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                        
                        <div className="show-theater">
                          <p className="theater-name">{show.theater_name}</p>
                          <p className="theater-address">{show.theater_address}</p>
                        </div>

                        <div className="show-price">₹{show.price}</div>

                        <div className="show-availability">
                          <span className={show.available_seats > 0 ? "available" : "unavailable"}>
                            {show.available_seats > 0 
                              ? `${show.available_seats} seats` 
                              : "Sold Out"}
                          </span>
                        </div>

                        <button
                          className="btn-select-show"
                          disabled={show.available_seats === 0 || !token}
                          onClick={() => onSelectShow(show)}
                        >
                          {!token ? "Login to Book" : "Select Seats"}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
