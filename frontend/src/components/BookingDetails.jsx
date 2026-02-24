import { useEffect, useState } from "react";

export function BookingDetails({ booking, onClose, onProceedToPayment }) {
  const [bookingDetails, setBookingDetails] = useState(null);

  useEffect(() => {
    if (booking) {
      setBookingDetails(booking);
    }
  }, [booking]);

  if (!bookingDetails) return null;

  const showTime = new Date(bookingDetails.show_time || bookingDetails.show?.show_time);
  const totalAmount = bookingDetails.amount || 0;
  const seatsCount = bookingDetails.seat_numbers?.length || 0;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="booking-details-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🎫 Booking Summary</h2>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="modal-content">
          {/* Movie & Theater Section */}
          <div className="booking-section movie-info">
            <h3>Movie & Theater</h3>
            <div className="info-grid">
              <div className="info-item">
                <label>Movie Title</label>
                <p className="value">{bookingDetails.movie_title || bookingDetails.movie}</p>
              </div>
              <div className="info-item">
                <label>Theater Name</label>
                <p className="value">{bookingDetails.theater_name || bookingDetails.theater}</p>
              </div>
              <div className="info-item">
                <label>Location</label>
                <p className="value">{bookingDetails.theater_address || `${bookingDetails.city}`}</p>
              </div>
              <div className="info-item">
                <label>Screen</label>
                <p className="value">{bookingDetails.screen || "N/A"}</p>
              </div>
            </div>
          </div>

          {/* Show Details Section */}
          <div className="booking-section show-info">
            <h3>Show Details</h3>
            <div className="info-grid">
              <div className="info-item highlight">
                <label>Show Date & Time</label>
                <p className="value date-time">
                  {showTime.toLocaleDateString([], { 
                    weekday: "short", 
                    year: "numeric", 
                    month: "short", 
                    day: "numeric" 
                  })} at {showTime.toLocaleTimeString([], { 
                    hour: "2-digit", 
                    minute: "2-digit" 
                  })}
                </p>
              </div>
              <div className="info-item">
                <label>Duration</label>
                <p className="value">{bookingDetails.duration || "N/A"} minutes</p>
              </div>
              <div className="info-item">
                <label>Language</label>
                <p className="value badge-inline">{bookingDetails.language || "N/A"}</p>
              </div>
              <div className="info-item">
                <label>Genre</label>
                <p className="value badge-inline">{bookingDetails.genre || "N/A"}</p>
              </div>
            </div>
          </div>

          {/* Seats Section */}
          {bookingDetails.seat_numbers && Array.isArray(bookingDetails.seat_numbers) && (
            <div className="booking-section seats-info">
              <h3>Selected Seats</h3>
              <div className="seats-display">
                {bookingDetails.seat_numbers.map((seat) => (
                  <span key={seat} className="seat-badge">{seat}</span>
                ))}
              </div>
            </div>
          )}

          {/* Price Breakdown Section */}
          <div className="booking-section price-info">
            <h3>Price Breakdown</h3>
            <div className="price-breakdown">
              <div className="price-row">
                <span className="price-label">Ticket Price per Seat</span>
                <span className="price-value">₹{bookingDetails.price || (bookingDetails.amount / seatsCount).toFixed(0)}</span>
              </div>
              <div className="price-row">
                <span className="price-label">Number of Seats</span>
                <span className="price-value">{seatsCount}</span>
              </div>
              <div className="price-row divider">
                <span className="price-label">Convenience Charges</span>
                <span className="price-value">₹0</span>
              </div>
              <div className="price-row total">
                <span className="price-label">Total Amount</span>
                <span className="price-value-total">₹{totalAmount.toFixed(0)}</span>
              </div>
            </div>
          </div>

          {/* Important Info */}
          <div className="booking-section important-info">
            <h3>ℹ️ Important Information</h3>
            <ul className="info-list">
              <li>Arrive 15 minutes before show time</li>
              <li>Entry is valid only with booked ticket</li>
              <li>No refunds after ticket confirmation</li>
              <li>Covid guidelines as per local authorities</li>
            </ul>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-secondary" onClick={onClose}>
            Back
          </button>
          <button className="btn btn-primary" onClick={() => onProceedToPayment(bookingDetails)}>
            Proceed to Payment
          </button>
        </div>
      </div>
    </div>
  );
}
