export async function request(path, options) {
  const response = await fetch(path, options);
  const contentType = response.headers.get("content-type") || "";
  const body = contentType.includes("application/json") ? await response.json() : {};

  if (!response.ok) {
    throw new Error(body.detail || `Request failed with status ${response.status}`);
  }
  return body;
}

export const services = [
  {
    id: "catalog",
    name: "Catalog",
    role: "Product discovery",
    description: "Provides the product shelf and product details.",
    endpoint: "/api/catalog",
    port: 8001,
    routes: ["GET /products", "GET /products/{id}"],
    color: "sage",
  },
  {
    id: "inventory",
    name: "Inventory",
    role: "Stock control",
    description: "Tracks available quantities and reserves stock.",
    endpoint: "/api/inventory",
    port: 8002,
    routes: ["GET /inventory", "POST /inventory/{id}/reserve"],
    color: "ochre",
  },
  {
    id: "orders",
    name: "Orders",
    role: "Checkout",
    description: "Validates products, reserves stock, and records orders.",
    endpoint: "/api/orders",
    port: 8003,
    routes: ["GET /orders", "POST /orders"],
    color: "clay",
  },
];
