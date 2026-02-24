import { useEffect, useState } from "react";
import { statesData, popularCities } from "../data/locations";

export function LocationSelector({ selectedCity, onCitySelect }) {
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedState, setSelectedState] = useState("Karnataka");
  const states = Object.keys(statesData);

  const citiesInState = selectedState ? statesData[selectedState].cities : [];

  return (
    <div className="location-selector">
      <div className="location-selector-container">
        <div className="location-picker">
          <svg className="icon-location" width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
            <path d="M10 2a5 5 0 0 0-5 5c0 4 5 9 5 9s5-5 5-9a5 5 0 0 0-5-5zm0 7a2 2 0 1 1 0-4 2 2 0 0 1 0 4z"/>
          </svg>
          
          <div className="location-menu">
            <button 
              className="location-selected"
              onClick={() => setShowDropdown(!showDropdown)}
            >
              <span className="city-name">{selectedCity}</span>
              <span className={`arrow ${showDropdown ? "open" : ""}`}>▼</span>
            </button>

            {showDropdown && (
              <div className="dropdown-menu">
                <div className="dropdown-header">
                  <p className="section-title">Popular Cities</p>
                </div>
                <div className="popular-cities">
                  {popularCities.map((city) => (
                    <button
                      key={city.name}
                      className={`city-option ${selectedCity === city.name ? "active" : ""}`}
                      onClick={() => {
                        onCitySelect(city.name);
                        setShowDropdown(false);
                      }}
                    >
                      <span>{city.name}</span>
                      <span className="state-name">{city.state}</span>
                    </button>
                  ))}
                </div>

                <div className="dropdown-divider"></div>

                <div className="states-section">
                  <p className="section-title">All States & Cities</p>
                  <div className="states-grid">
                    {states.map((state) => (
                      <button
                        key={state}
                        className={`state-option ${selectedState === state ? "active" : ""}`}
                        onClick={() => setSelectedState(state)}
                      >
                        <span className="state-icon">{statesData[state].icon}</span>
                        <span>{state}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {selectedState && (
                  <div className="cities-section">
                    <p className="section-title">Cities in {selectedState}</p>
                    <div className="cities-list">
                      {citiesInState.map((city) => (
                        <button
                          key={city}
                          className={`city-option-full ${selectedCity === city ? "active" : ""}`}
                          onClick={() => {
                            onCitySelect(city);
                            setShowDropdown(false);
                          }}
                        >
                          {city}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
