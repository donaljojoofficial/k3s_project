# Corner Shop

A simple shop app with a React frontend and three independent Python/FastAPI services:

- **Catalog** serves the product list and details.
- **Inventory** tracks available stock and reserves it for orders.
- **Orders** checks the catalog, asks inventory to reserve stock, and returns recent orders.

The website has three pages: **Shop** lets you search and sort products, check stock, and place an order; **Orders** shows searchable order history and spending summaries; **Services** checks each API's health and links to its interactive API docs.

The demo keeps its data in memory, so orders and stock changes reset when their service restarts.

## Run locally

Requirements: Python 3.10+ and Node.js 20+ with npm.

From the project root, create a Python environment and install the API dependencies:

```sh
python3 -m venv .venv
. .venv/bin/activate
pip install -r services/catalog/requirements.txt \
  -r services/inventory/requirements.txt \
  -r services/orders/requirements.txt
```

In three separate terminals opened at the project root, activate `.venv` and start each API:

```sh
. .venv/bin/activate
uvicorn main:app --app-dir services/catalog --reload --port 8001
```

```sh
. .venv/bin/activate
uvicorn main:app --app-dir services/inventory --reload --port 8002
```

```sh
. .venv/bin/activate
CATALOG_URL=http://localhost:8001 INVENTORY_URL=http://localhost:8002 \
  uvicorn main:app --app-dir services/orders --reload --port 8003
```

In another terminal, start the React frontend:

```sh
cd frontend
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). The frontend's development proxy connects it to the three local APIs.

## API endpoints

| Service | Port | Endpoints |
| --- | ---: | --- |
| Catalog | 8001 | `GET /health`, `GET /products`, `GET /products/{product_id}` |
| Inventory | 8002 | `GET /health`, `GET /inventory`, `POST /inventory/{product_id}/reserve` |
| Orders | 8003 | `GET /health`, `GET /orders`, `POST /orders` |

Create an order with JSON such as `{"product_id": 1, "quantity": 2}`.
