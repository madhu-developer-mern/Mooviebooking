import datetime as dt

from pydantic import BaseModel, EmailStr, Field


class MovieOut(BaseModel):
    id: int
    title: str
    language: str
    genre: str
    duration_mins: int
    poster_url: str
    description: str

    model_config = {"from_attributes": True}


class ShowOut(BaseModel):
    id: int
    movie_id: int
    theater_id: int
    start_time: dt.datetime
    price: float
    movie_title: str
    theater_name: str
    city: str


class SeatOut(BaseModel):
    id: int
    seat_number: str
    row_label: str
    seat_type: str
    status: str

    model_config = {"from_attributes": True}


class BookingCreate(BaseModel):
    show_id: int
    seat_ids: list[int] = Field(min_length=1)
    customer_name: str = Field(min_length=2, max_length=120)
    customer_email: EmailStr


class BookingOut(BaseModel):
    id: int
    show_id: int
    customer_name: str
    customer_email: EmailStr
    total_amount: float
    created_at: dt.datetime
    seat_numbers: list[str]
    show_time: dt.datetime
    movie_title: str
    theater_name: str


class HealthOut(BaseModel):
    status: str
