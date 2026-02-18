from pydantic import BaseModel, Field


class PaymentCreate(BaseModel):
    booking_type: str = Field(pattern="^(railway|bus|movie)$")
    booking_id: str
    method: str = Field(min_length=2, max_length=40)
