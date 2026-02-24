import { useState } from "react";
import { LocationSelector } from "./LocationSelector";

export function Header({ user, token, selectedCity, onCitySelect, onOpenAuthModal, onLogout, onNavigateToService }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="app-header">
      <div className="header-container">
        {/* Logo Section */}
        <div className="logo-section">
          <div className="logo">
            <span className="logo-icon">🎬</span>
            <span className="logo-text">BookMovies</span>
          </div>
        </div>

        {/* Location Selector - Desktop */}
        <div className="location-section-header">
          <LocationSelector selectedCity={selectedCity} onCitySelect={onCitySelect} />
        </div>

        {/* Navigation & Auth */}
        <div className="nav-section">
          <nav className="nav-links">
            <button className="nav-link" onClick={() => onNavigateToService("movie")}>
              🎬 Movies
            </button>
            <button className="nav-link" onClick={() => onNavigateToService("railway")}>
              🚂 Trains
            </button>
            <button className="nav-link" onClick={() => onNavigateToService("bus")}>
              🚌 Buses
            </button>
          </nav>

          <div className="auth-section">
            {!token ? (
              <>
                <button className="btn-signin" onClick={() => onOpenAuthModal("login")}>
                  Sign In
                </button>
                <button className="btn-signup" onClick={() => onOpenAuthModal("register")}>
                  Sign Up
                </button>
              </>
            ) : (
              <div className="user-menu">
                <div className="user-info">
                  <span className="user-emoji">👤</span>
                  <span className="user-name">{user?.name || "User"}</span>
                </div>
                <button className="btn-logout" onClick={onLogout}>
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Menu Toggle */}
        <button className="mobile-menu-btn" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
          ☰
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="mobile-menu">
          <nav className="mobile-nav">
            <button className="mobile-nav-link" onClick={() => {
              onNavigateToService("movie");
              setMobileMenuOpen(false);
            }}>
              🎬 Movies
            </button>
            <button className="mobile-nav-link" onClick={() => {
              onNavigateToService("railway");
              setMobileMenuOpen(false);
            }}>
              🚂 Trains
            </button>
            <button className="mobile-nav-link" onClick={() => {
              onNavigateToService("bus");
              setMobileMenuOpen(false);
            }}>
              🚌 Buses
            </button>
          </nav>
          <div className="mobile-auth">
            {!token ? (
              <>
                <button className="btn-signin-mobile" onClick={() => {
                  onOpenAuthModal("login");
                  setMobileMenuOpen(false);
                }}>
                  Sign In
                </button>
              </>
            ) : (
              <button className="btn-logout-mobile" onClick={() => {
                onLogout();
                setMobileMenuOpen(false);
              }}>
                Logout
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
