import os
from threading import Lock
from uuid import uuid4

import httpx
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="Orders Service")

CATALOG_URL = os.getenv("CATALOG_URL", "http://localhost:8001")
INVENTORY_URL = os.getenv("INVENTORY_URL", "http://localhost:8002")
orders = []
orders_lock = Lock()


class OrderRequest(BaseModel):
    product_id: int
    quantity: int = Field(gt=0)


def service_error(service: str):
    raise HTTPException(status_code=503, detail=f"{service} service is unavailable")


@app.get("/health")
def health():
    return {"status": "ok", "service": "orders"}


@app.get("/orders")
def list_orders():
    with orders_lock:
        return list(orders)


@app.post("/orders", status_code=201)
async def create_order(order_request: OrderRequest):
    timeout = httpx.Timeout(3.0)
    async with httpx.AsyncClient(timeout=timeout) as client:
        try:
            product_response = await client.get(
                f"{CATALOG_URL}/products/{order_request.product_id}"
            )
        except httpx.RequestError:
            service_error("Catalog")
        if product_response.status_code == 404:
            raise HTTPException(status_code=404, detail="Product not found")
        if not product_response.is_success:
            service_error("Catalog")

        try:
            inventory_response = await client.post(
                f"{INVENTORY_URL}/inventory/{order_request.product_id}/reserve",
                json={"quantity": order_request.quantity},
            )
        except httpx.RequestError:
            service_error("Inventory")
        if inventory_response.status_code in (404, 409):
            raise HTTPException(
                status_code=inventory_response.status_code,
                detail=inventory_response.json().get("detail", "Unable to reserve stock"),
            )
        if not inventory_response.is_success:
            service_error("Inventory")

    product = product_response.json()
    created_order = {
        "id": str(uuid4()),
        "product_id": product["id"],
        "product_name": product["name"],
        "quantity": order_request.quantity,
        "unit_price": product["price"],
        "total": round(product["price"] * order_request.quantity, 2),
    }
    with orders_lock:
        orders.insert(0, created_order)
    return created_order
