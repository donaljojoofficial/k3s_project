from threading import Lock

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="Inventory Service")

STOCK = {1: 12, 2: 18, 3: 7}
stock_lock = Lock()


class Reservation(BaseModel):
    quantity: int = Field(gt=0)


@app.get("/health")
def health():
    return {"status": "ok", "service": "inventory"}


@app.get("/inventory")
def get_inventory():
    with stock_lock:
        return [{"product_id": product_id, "quantity": quantity} for product_id, quantity in STOCK.items()]


@app.post("/inventory/{product_id}/reserve")
def reserve_stock(product_id: int, reservation: Reservation):
    with stock_lock:
        if product_id not in STOCK:
            raise HTTPException(status_code=404, detail="Product inventory not found")
        if STOCK[product_id] < reservation.quantity:
            raise HTTPException(status_code=409, detail="Not enough stock available")
        STOCK[product_id] -= reservation.quantity
        return {"product_id": product_id, "quantity": STOCK[product_id]}
