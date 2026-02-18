import datetime as dt

from pydantic import BaseModel, Field


class RailwayBookingCreate(BaseModel):
    from_city: str = Field(min_length=2, max_length=80)
    to_city: str = Field(min_length=2, max_length=80)
    travel_date: dt.date
    seat_class: str = Field(min_length=2, max_length=20)
    seats: int = Field(ge=1, le=12)


class BusBookingCreate(BaseModel):
    operator: str = Field(min_length=2, max_length=100)
    from_city: str = Field(min_length=2, max_length=80)
    to_city: str = Field(min_length=2, max_length=80)
    travel_date: dt.date
    seats: int = Field(ge=1, le=12)


class MovieBookingCreate(BaseModel):
    show_id: str
    seat_numbers: list[str] = Field(min_length=1)
