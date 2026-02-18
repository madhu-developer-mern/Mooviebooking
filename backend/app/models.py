import datetime as dt

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, UniqueConstraint
from sqlalchemy.orm import relationship

from .database import Base


class Movie(Base):
    __tablename__ = "movies"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(120), nullable=False, index=True)
    language = Column(String(40), nullable=False)
    genre = Column(String(80), nullable=False)
    duration_mins = Column(Integer, nullable=False)
    poster_url = Column(String(255), nullable=False)
    description = Column(String(800), nullable=False)

    shows = relationship("Show", back_populates="movie", cascade="all, delete-orphan")


class Theater(Base):
    __tablename__ = "theaters"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    city = Column(String(80), nullable=False, index=True)
    address = Column(String(255), nullable=False)

    shows = relationship("Show", back_populates="theater", cascade="all, delete-orphan")


class Show(Base):
    __tablename__ = "shows"

    id = Column(Integer, primary_key=True, index=True)
    movie_id = Column(Integer, ForeignKey("movies.id", ondelete="CASCADE"), nullable=False, index=True)
    theater_id = Column(Integer, ForeignKey("theaters.id", ondelete="CASCADE"), nullable=False, index=True)
    start_time = Column(DateTime, nullable=False, index=True)
    price = Column(Float, nullable=False)

    movie = relationship("Movie", back_populates="shows")
    theater = relationship("Theater", back_populates="shows")
    seats = relationship("ShowSeat", back_populates="show", cascade="all, delete-orphan")
    bookings = relationship("Booking", back_populates="show", cascade="all, delete-orphan")


class ShowSeat(Base):
    __tablename__ = "show_seats"
    __table_args__ = (UniqueConstraint("show_id", "seat_number", name="uq_show_seat_number"),)

    id = Column(Integer, primary_key=True, index=True)
    show_id = Column(Integer, ForeignKey("shows.id", ondelete="CASCADE"), nullable=False, index=True)
    seat_number = Column(String(10), nullable=False)
    row_label = Column(String(4), nullable=False, index=True)
    seat_type = Column(String(20), nullable=False, default="Regular")
    status = Column(String(20), nullable=False, default="available", index=True)

    show = relationship("Show", back_populates="seats")
    booking_links = relationship("BookingSeat", back_populates="show_seat", cascade="all, delete-orphan")


class Booking(Base):
    __tablename__ = "bookings"

    id = Column(Integer, primary_key=True, index=True)
    show_id = Column(Integer, ForeignKey("shows.id", ondelete="CASCADE"), nullable=False, index=True)
    customer_name = Column(String(120), nullable=False)
    customer_email = Column(String(120), nullable=False, index=True)
    total_amount = Column(Float, nullable=False)
    created_at = Column(DateTime, nullable=False, default=dt.datetime.utcnow)

    show = relationship("Show", back_populates="bookings")
    seats = relationship("BookingSeat", back_populates="booking", cascade="all, delete-orphan")


class BookingSeat(Base):
    __tablename__ = "booking_seats"
    __table_args__ = (UniqueConstraint("booking_id", "show_seat_id", name="uq_booking_show_seat"),)

    id = Column(Integer, primary_key=True, index=True)
    booking_id = Column(Integer, ForeignKey("bookings.id", ondelete="CASCADE"), nullable=False, index=True)
    show_seat_id = Column(Integer, ForeignKey("show_seats.id", ondelete="CASCADE"), nullable=False, index=True)

    booking = relationship("Booking", back_populates="seats")
    show_seat = relationship("ShowSeat", back_populates="booking_links")
