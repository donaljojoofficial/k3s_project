import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BrowserRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";
import { request, services } from "./api.js";

const money = (amount) => `$${amount.toFixed(2)}`;

function Header() {
  return (
    <header className="topbar">
      <Link className="brand" to="/" aria-label="Corner Shop home">
        <span className="brand-mark">c</span>
        <span>corner<span className="brand-light">shop</span></span>
      </Link>
      <nav className="site-nav" aria-label="Main navigation">
        <NavLink to="/" end className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
          Shop
        </NavLink>
        <NavLink to="/orders" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
          Orders
        </NavLink>
        <NavLink to="/services" className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}>
          Services
        </NavLink>
      </nav>
      <span className="site-note"><span /> small shop, three services</span>
    </header>
  );
}

function Footer() {
  return (
    <footer>
      <span>Good things, close to home.</span>
      <span>Powered by three tiny services <span aria-hidden="true">✳</span></span>
    </footer>
  );
}

function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}

function ErrorMessage({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="message error" role="alert">
      {message}
      {onRetry && <button type="button" onClick={onRetry}>Retry</button>}
    </div>
  );
}

function ShopPage() {
  const [products, setProducts] = useState([]);
  const [inventory, setInventory] = useState({});
  const [orders, setOrders] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("featured");
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async () => {
    setError("");
    try {
      const [catalog, stock, recentOrders] = await Promise.all([
        request("/api/catalog/products"),
        request("/api/inventory/inventory"),
        request("/api/orders/orders"),
      ]);
      setProducts(catalog);
      setInventory(Object.fromEntries(stock.map((item) => [item.product_id, item.quantity])));
      setOrders(recentOrders);
      setSelectedProduct((current) =>
        catalog.some((product) => String(product.id) === current)
          ? current
          : String(catalog[0]?.id ?? ""),
      );
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function placeOrder(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    setPlacingOrder(true);
    try {
      const order = await request("/api/orders/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: Number(selectedProduct),
          quantity: Number(quantity),
        }),
      });
      setNotice(`Order placed for ${order.quantity} × ${order.product_name}.`);
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setPlacingOrder(false);
    }
  }

  const selected = products.find((product) => String(product.id) === selectedProduct);
  const visibleProducts = useMemo(() => {
    const filtered = products.filter((product) =>
      product.name.toLowerCase().includes(search.trim().toLowerCase()),
    );
    if (sort === "price-low") return filtered.sort((a, b) => a.price - b.price);
    if (sort === "price-high") return filtered.sort((a, b) => b.price - a.price);
    return filtered;
  }, [products, search, sort]);

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">THE EVERYDAY GOOD STUFF</p>
          <h1>A little something<br />for your day.</h1>
          <p className="hero-subtitle">Thoughtful essentials, just a few clicks away.</p>
        </div>
        <div className="hero-art" aria-hidden="true">
          <span className="sun" />
          <span className="cup"><span /></span>
          <span className="steam steam-one" />
          <span className="steam steam-two" />
          <span className="hero-leaf">✳</span>
        </div>
      </section>

      <ErrorMessage message={error} onRetry={refresh} />
      {notice && <div className="message success" role="status">{notice}</div>}

      <section className="shop-grid">
        <div className="products-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">FRESH PICKS</p>
              <h2>Shop the shelf</h2>
            </div>
            <span className="item-count">{visibleProducts.length} of {products.length} items</span>
          </div>
          <div className="catalog-controls">
            <label className="search-field">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Find a favorite"
                aria-label="Search products"
              />
            </label>
            <label className="sort-field">
              <span className="sr-only">Sort products</span>
              <select value={sort} onChange={(event) => setSort(event.target.value)}>
                <option value="featured">Featured</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
              </select>
            </label>
          </div>
          {loading ? (
            <p className="muted">Loading the shelf…</p>
          ) : visibleProducts.length === 0 ? (
            <div className="empty-state compact-empty">
              <span className="empty-icon">⌕</span>
              <h3>No matching finds</h3>
              <p>Try another product name.</p>
            </div>
          ) : (
            <div className="product-list">
              {visibleProducts.map((product) => {
                const originalIndex = products.findIndex((item) => item.id === product.id);
                return (
                  <article className={`product-card card-${originalIndex % 3}`} key={product.id}>
                    <div className="product-art" aria-hidden="true">
                      <span>{["☕", "🍵", "🍫"][originalIndex % 3]}</span>
                    </div>
                    <div className="product-info">
                      <div className="product-title">
                        <h3>{product.name}</h3>
                        <span className="price">{money(product.price)}</span>
                      </div>
                      <p className="stock">
                        {inventory[product.id] > 0
                          ? `${inventory[product.id]} in stock`
                          : "Sold out"}
                      </p>
                      <button
                        className="add-button"
                        type="button"
                        disabled={inventory[product.id] < 1}
                        onClick={() => {
                          setSelectedProduct(String(product.id));
                          document.getElementById("order-form").scrollIntoView({ behavior: "smooth" });
                        }}
                      >
                        {inventory[product.id] > 0 ? "Choose this" : "Unavailable"}
                        <span aria-hidden="true">↗</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <aside className="order-column">
          <form id="order-form" className="order-card" onSubmit={placeOrder}>
            <p className="eyebrow">QUICK ORDER</p>
            <h2>Make it yours.</h2>
            <label htmlFor="product">Pick a favorite</label>
            <select
              id="product"
              value={selectedProduct}
              onChange={(event) => setSelectedProduct(event.target.value)}
              required
              disabled={!products.length}
            >
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} — {money(product.price)}
                </option>
              ))}
            </select>
            <label htmlFor="quantity">How many?</label>
            <div className="quantity-control">
              <button
                type="button"
                aria-label="Decrease quantity"
                onClick={() => setQuantity((value) => Math.max(1, Number(value) - 1))}
              >−</button>
              <input
                id="quantity"
                type="number"
                min="1"
                max={selected ? inventory[selected.id] || 1 : 1}
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                required
              />
              <button
                type="button"
                aria-label="Increase quantity"
                onClick={() => setQuantity((value) => Math.min(
                  selected ? inventory[selected.id] || 1 : 1,
                  Number(value) + 1,
                ))}
              >+</button>
            </div>
            <div className="order-total">
              <span>Estimated total</span>
              <strong>{money((selected?.price || 0) * (Number(quantity) || 0))}</strong>
            </div>
            <button
              className="submit-button"
              type="submit"
              disabled={placingOrder || loading || !selected || inventory[selected.id] < 1}
            >
              {placingOrder ? "Placing order…" : "Place my order"} <span aria-hidden="true">→</span>
            </button>
            <p className="fine-print">Stock updates as soon as your order is placed.</p>
          </form>

          <div className="orders-card">
            <div className="orders-heading">
              <div><p className="eyebrow">THE LATEST</p><h2>Recent orders</h2></div>
              <Link className="text-link" to="/orders">View all →</Link>
            </div>
            {orders.length === 0 ? (
              <p className="muted">Your first order will show up here.</p>
            ) : (
              <ul className="order-list">
                {orders.slice(0, 3).map((order) => (
                  <li key={order.id}>
                    <span className="order-dot" />
                    <span className="order-description">
                      <strong>{order.quantity} × {order.product_name}</strong>
                      <small>Order #{order.id.slice(0, 6)}</small>
                    </span>
                    <strong>{money(order.total)}</strong>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </section>
    </>
  );
}

function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshedAt, setRefreshedAt] = useState(null);
  const navigate = useNavigate();

  const refresh = useCallback(async () => {
    setError("");
    try {
      setOrders(await request("/api/orders/orders"));
      setRefreshedAt(new Date());
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const visibleOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return orders;
    return orders.filter((order) =>
      order.product_name.toLowerCase().includes(term) || order.id.toLowerCase().includes(term),
    );
  }, [orders, search]);
  const totalItems = orders.reduce((sum, order) => sum + order.quantity, 0);
  const totalSpent = orders.reduce((sum, order) => sum + order.total, 0);

  return (
    <section className="inner-page">
      <PageHeading
        eyebrow="YOUR CORNER SHOP"
        title="The order book."
        description="Every little pick, together in one place."
        action={
          <button className="outline-button" type="button" onClick={refresh} disabled={loading}>
            <span aria-hidden="true">↻</span> {loading ? "Refreshing…" : "Refresh"}
          </button>
        }
      />
      {refreshedAt && <p className="updated-note">Updated {refreshedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>}
      <ErrorMessage message={error} onRetry={refresh} />

      <div className="summary-grid">
        <article className="summary-card">
          <span className="summary-icon sage">↗</span>
          <span className="summary-label">Orders placed</span>
          <strong>{orders.length}</strong>
        </article>
        <article className="summary-card">
          <span className="summary-icon ochre">▤</span>
          <span className="summary-label">Items picked</span>
          <strong>{totalItems}</strong>
        </article>
        <article className="summary-card">
          <span className="summary-icon clay">$</span>
          <span className="summary-label">Total spent</span>
          <strong>{money(totalSpent)}</strong>
        </article>
      </div>

      <div className="list-heading">
        <div>
          <p className="eyebrow">ORDER HISTORY</p>
          <h2>All the good stuff</h2>
        </div>
        <label className="search-field order-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search orders"
            aria-label="Search orders by product or ID"
          />
        </label>
      </div>

      {loading ? (
        <p className="muted">Loading your orders…</p>
      ) : visibleOrders.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">{orders.length ? "⌕" : "↗"}</span>
          <h3>{orders.length ? "No orders match that search" : "Your order book is empty"}</h3>
          <p>{orders.length ? "Try a different product name or order number." : "Once you find a favorite, it will show up here."}</p>
          {!orders.length && (
            <button className="submit-button empty-cta" type="button" onClick={() => navigate("/")}>
              Browse the shelf <span aria-hidden="true">→</span>
            </button>
          )}
        </div>
      ) : (
        <div className="history-list">
          {visibleOrders.map((order) => (
            <article className="history-card" key={order.id}>
              <div className="history-product-art" aria-hidden="true">
                {order.product_name === "Tea" ? "🍵" : order.product_name === "Cocoa" ? "🍫" : "☕"}
              </div>
              <div className="history-main">
                <div className="history-title">
                  <div>
                    <span className="order-id">ORDER #{order.id.slice(0, 8).toUpperCase()}</span>
                    <h3>{order.product_name}</h3>
                  </div>
                  <span className="placed-pill"><span /> placed</span>
                </div>
                <div className="history-meta">
                  <span>Quantity <strong>{order.quantity}</strong></span>
                  <span>Unit price <strong>{money(order.unit_price)}</strong></span>
                  <span className="history-total">{money(order.total)}</span>
                </div>
              </div>
              <details className="history-details">
                <summary>Details</summary>
                <p>Full order ID: <code>{order.id}</code></p>
                <p>Product #{order.product_id} · {order.quantity} × {money(order.unit_price)}</p>
              </details>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

function ServicesPage() {
  const [health, setHealth] = useState({});
  const [checking, setChecking] = useState(false);
  const [checkedAt, setCheckedAt] = useState(null);

  const checkServices = useCallback(async () => {
    setChecking(true);
    const results = await Promise.all(services.map(async (service) => {
      try {
        const result = await request(`${service.endpoint}/health`);
        return [service.id, { online: true, name: result.service }];
      } catch {
        return [service.id, { online: false, name: service.id }];
      }
    }));
    setHealth(Object.fromEntries(results));
    setCheckedAt(new Date());
    setChecking(false);
  }, []);

  useEffect(() => {
    checkServices();
  }, [checkServices]);

  const onlineCount = Object.values(health).filter((item) => item.online).length;

  return (
    <section className="inner-page">
      <PageHeading
        eyebrow="BEHIND THE COUNTER"
        title="Three small services."
        description="Each part has one job. Together, they get your order on its way."
        action={
          <button className="outline-button" type="button" onClick={checkServices} disabled={checking}>
            <span aria-hidden="true">↻</span> {checking ? "Checking…" : "Check services"}
          </button>
        }
      />
      {checkedAt && (
        <div className="health-summary" role="status">
          <span className={`health-indicator ${onlineCount === services.length ? "online" : "offline"}`} />
          <strong>{onlineCount} of {services.length} services responding</strong>
          <span>Last checked {checkedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
        </div>
      )}

      <div className="service-grid">
        {services.map((service, index) => {
          const status = health[service.id];
          return (
            <article className="service-card" key={service.id}>
              <div className={`service-card-art ${service.color}`} aria-hidden="true">
                {["▦", "◉", "↗"][index]}
                <span className={`service-card-status ${status?.online ? "online" : status ? "offline" : "pending"}`} />
              </div>
              <div className="service-card-body">
                <p className="eyebrow">{service.role}</p>
                <h2>{service.name}</h2>
                <p className="service-description">{service.description}</p>
                <div className="service-routes">
                  {service.routes.map((route) => <code key={route}>{route}</code>)}
                </div>
                <div className="service-card-footer">
                  <span>{status?.online ? "Responding" : status ? "Not reachable" : "Checking…"}</span>
                  <a href={`http://localhost:${service.port}/docs`} target="_blank" rel="noreferrer">
                    API docs <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <section className="flow-card">
        <div>
          <p className="eyebrow">WHAT HAPPENS AT CHECKOUT</p>
          <h2>A small team effort.</h2>
          <p>The Orders service coordinates with Catalog and Inventory before saving a new order.</p>
        </div>
        <ol className="flow-steps">
          <li><span>01</span><strong>Catalog</strong><small>Confirms the product</small></li>
          <li><span>02</span><strong>Inventory</strong><small>Reserves the stock</small></li>
          <li><span>03</span><strong>Orders</strong><small>Records the order</small></li>
        </ol>
      </section>
    </section>
  );
}

function NotFoundPage() {
  return (
    <section className="empty-state not-found">
      <span className="empty-icon">?</span>
      <h1>That page isn't on the shelf.</h1>
      <p>Let's get you back to the good stuff.</p>
      <Link className="submit-button empty-cta" to="/">Back to shop <span aria-hidden="true">→</span></Link>
    </section>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <main className="page-shell">
        <Header />
        <Routes>
          <Route path="/" element={<ShopPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        <Footer />
      </main>
    </BrowserRouter>
  );
}
