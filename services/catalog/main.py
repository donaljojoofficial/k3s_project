from fastapi import FastAPI, HTTPException

app = FastAPI(title="Catalog Service")

PRODUCTS = [
    {"id": 1, "name": "Coffee", "price": 12.50},
    {"id": 2, "name": "Tea", "price": 8.00},
    {"id": 3, "name": "Cocoa", "price": 10.25},
]


@app.get("/health")
def health():
    return {"status": "ok", "service": "catalog"}


@app.get("/products")
def list_products():
    return PRODUCTS


@app.get("/products/{product_id}")
def get_product(product_id: int):
    for product in PRODUCTS:
        if product["id"] == product_id:
            return product
    raise HTTPException(status_code=404, detail="Product not found")
