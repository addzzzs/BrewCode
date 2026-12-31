import { useEffect, useState } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import "./App.css";

const menuCurrency = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});

function readSession() {
  try {
    return JSON.parse(localStorage.getItem("brewcode-session")) || null;
  } catch (_error) {
    return null;
  }
}

async function apiRequest(path, options = {}, token) {
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || "Request failed.");
  return body;
}

function ProtectedRoute({ session, allowedRoles, children }) {
  if (!session) return <Navigate to="/login" replace />;
  if (!allowedRoles.includes(session.user.role)) {
    return <Navigate to={`/${session.user.role}`} replace />;
  }
  return children;
}

function Layout({ session, onLogout, children }) {
  return (
    <main>
      <nav>
        <Link to="/">Menu</Link>
        {session && <Link to={`/${session.user.role}`}>Dashboard</Link>}
        {session ? (
          <button type="button" onClick={onLogout}>
            Logout {session.user.username}
          </button>
        ) : (
          <Link to="/login">Login</Link>
        )}
      </nav>
      {children}
    </main>
  );
}

function ProductCard({ product, isNew = false }) {
  return (
    <article className={`menu-product${product.isAvailable ? "" : " menu-product--unavailable"}`}>
      <div className="menu-product-heading">
        <h3>{product.name}</h3>
        {isNew && <span className="menu-badge menu-badge--new">New</span>}
      </div>
      {!product.isAvailable && (
        <p className="menu-unavailable" role="status">Currently unavailable</p>
      )}
      <ul className="menu-options">
        {product.sizes.map((size) => (
          <li key={size.name}>
            <span>{size.name}</span>
            <strong>{menuCurrency.format(Number(size.price))}</strong>
          </li>
        ))}
      </ul>
      {product.addOns.length > 0 && (
        <div className="menu-add-ons">
          <h4>Add-ons</h4>
          <ul className="menu-options">
            {product.addOns.map((addOn) => (
              <li key={addOn.name}>
                <span>{addOn.name}</span>
                <strong>+{menuCurrency.format(Number(addOn.price))}</strong>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="menu-temperatures">
        {product.temperatureOptions.map((option) => (
          <span key={option}>{option === "iced" ? "Iced" : "Hot"}</span>
        ))}
      </p>
    </article>
  );
}

function CustomerMenu() {
  const [menu, setMenu] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadMenu() {
    setLoading(true);
    setError("");
    try {
      setMenu(await apiRequest("/api/menu"));
    } catch (requestError) {
      setMenu(null);
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadMenu();
  }, []);

  const hasProducts = menu?.categories.some((category) => category.products.length > 0);

  return (
    <section className="customer-menu">
      <header className="menu-hero">
        <div>
          <p className="menu-eyebrow">Brew Code Coffee</p>
          <h1>Our menu</h1>
          <p>Made fresh and served at the counter.</p>
        </div>
        <button type="button" className="menu-refresh" onClick={loadMenu} disabled={loading}>
          {loading ? "Refreshing..." : "Refresh menu"}
        </button>
      </header>

      {loading && <p className="menu-message" role="status">Loading the menu...</p>}
      {error && (
        <div className="menu-message menu-error" role="alert">
          <p>We couldn't load the menu. {error}</p>
          <button type="button" onClick={loadMenu}>Try again</button>
        </div>
      )}
      {!loading && !error && !hasProducts && (
        <p className="menu-message">There are no products on the menu yet. Please check back soon.</p>
      )}

      {!loading && !error && hasProducts && (
        <>
          {menu.newProducts.length > 0 && (
            <section className="menu-section" aria-labelledby="new-products-heading">
              <div className="menu-section-heading">
                <div>
                  <p className="menu-eyebrow">Just added</p>
                  <h2 id="new-products-heading">New products</h2>
                </div>
              </div>
              <div className="menu-product-grid">
                {menu.newProducts.map((product) => (
                  <ProductCard key={product._id} product={product} isNew />
                ))}
              </div>
            </section>
          )}
          {menu.categories.map((category) => (
            <section className="menu-section" key={category._id || category.name}>
              <div className="menu-section-heading">
                <div>
                  <p className="menu-eyebrow">Explore</p>
                  <h2>{category.name}</h2>
                </div>
              </div>
              <div className="menu-product-grid">
                {category.products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
            </section>
          ))}
        </>
      )}
    </section>
  );
}

function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setError("");
    try {
      const session = await apiRequest("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      onLogin(session);
      navigate(`/${session.user.role}`);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <section>
      <h1>Sign in</h1>
      <form onSubmit={submit}>
        <label>
          Username
          <input value={username} onChange={(event) => setUsername(event.target.value)} required />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </label>
        <button type="submit">Login</button>
      </form>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

function CatalogManager({ session }) {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [categoryName, setCategoryName] = useState("");
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [editingProductId, setEditingProductId] = useState(null);
  const [product, setProduct] = useState({
    name: "",
    category: "",
    sizes: "[{\"name\":\"Regular\",\"price\":\"100.00\"}]",
    addOns: "[]",
    temperatureOptions: ["hot", "iced"],
    isAvailable: true,
  });
  const [error, setError] = useState("");

  async function loadCatalog() {
    try {
      const [categoryData, productData] = await Promise.all([
        apiRequest("/api/categories", {}, session.token),
        apiRequest("/api/products", {}, session.token),
      ]);
      setCategories(categoryData.categories);
      setProducts(productData.products);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  useEffect(() => {
    loadCatalog();
  }, [session.token]);

  async function saveCategory(event) {
    event.preventDefault();
    try {
      await apiRequest(
        editingCategoryId ? `/api/categories/${editingCategoryId}` : "/api/categories",
        {
          method: editingCategoryId ? "PATCH" : "POST",
          body: JSON.stringify({ name: categoryName }),
        },
        session.token,
      );
      setCategoryName("");
      setEditingCategoryId(null);
      await loadCatalog();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function editCategory(category) {
    setCategoryName(category.name);
    setEditingCategoryId(category._id);
  }

  async function saveProduct(event) {
    event.preventDefault();
    try {
      await apiRequest(
        editingProductId ? `/api/products/${editingProductId}` : "/api/products",
        {
          method: editingProductId ? "PUT" : "POST",
          body: JSON.stringify({
            name: product.name,
            category: product.category,
            sizes: JSON.parse(product.sizes),
            addOns: JSON.parse(product.addOns),
            temperatureOptions: product.temperatureOptions,
            isAvailable: product.isAvailable,
          }),
        },
        session.token,
      );
      setProduct({
        name: "",
        category: "",
        sizes: "[{\"name\":\"Regular\",\"price\":\"100.00\"}]",
        addOns: "[]",
        temperatureOptions: ["hot", "iced"],
        isAvailable: true,
      });
      setEditingProductId(null);
      await loadCatalog();
    } catch (requestError) {
      setError(requestError instanceof SyntaxError ? "Sizes and add-ons must be valid JSON." : requestError.message);
    }
  }

  function editProduct(item) {
    setProduct({
      name: item.name,
      category: item.category?._id || "",
      sizes: JSON.stringify(
        item.sizes.map(({ name, price }) => ({ name, price })),
        null,
        2,
      ),
      addOns: JSON.stringify(
        item.addOns.map(({ name, price }) => ({ name, price })),
        null,
        2,
      ),
      temperatureOptions: item.temperatureOptions,
      isAvailable: item.isAvailable,
    });
    setEditingProductId(item._id);
  }

  function cancelProductEdit() {
    setEditingProductId(null);
    setProduct({
      name: "",
      category: "",
      sizes: "[{\"name\":\"Regular\",\"price\":\"100.00\"}]",
      addOns: "[]",
      temperatureOptions: ["hot", "iced"],
      isAvailable: true,
    });
  }

  async function setAvailability(id, isAvailable) {
    try {
      await apiRequest(`/api/products/${id}/availability`, {
        method: "PATCH",
        body: JSON.stringify({ isAvailable }),
      }, session.token);
      await loadCatalog();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function archiveProduct(id, isArchived) {
    try {
      await apiRequest(`/api/products/${id}/archive`, {
        method: "PATCH",
        body: JSON.stringify({ isArchived }),
      }, session.token);
      await loadCatalog();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function deleteCategory(id) {
    try {
      await apiRequest(`/api/categories/${id}`, { method: "DELETE" }, session.token);
      await loadCatalog();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <section>
      <h2>Categories and products</h2>
      {error && <p role="alert">{error}</p>}
      <form onSubmit={saveCategory}>
        <input
          aria-label="Category name"
          placeholder="Category name"
          value={categoryName}
          onChange={(event) => setCategoryName(event.target.value)}
          required
        />
        <button type="submit">{editingCategoryId ? "Save category" : "Add category"}</button>
        {editingCategoryId && (
          <button
            type="button"
            onClick={() => {
              setCategoryName("");
              setEditingCategoryId(null);
            }}
          >
            Cancel
          </button>
        )}
      </form>
      <ul>
        {categories.map((category) => (
          <li key={category._id}>
            {category.name}
            <button type="button" onClick={() => editCategory(category)}>Edit</button>
            <button type="button" onClick={() => deleteCategory(category._id)}>Delete</button>
          </li>
        ))}
      </ul>

      <h3>{editingProductId ? "Edit product" : "Add product"}</h3>
      <form onSubmit={saveProduct}>
        <input
          aria-label="Product name"
          placeholder="Product name"
          value={product.name}
          onChange={(event) => setProduct({ ...product, name: event.target.value })}
          required
        />
        <select
          aria-label="Product category"
          value={product.category}
          onChange={(event) => setProduct({ ...product, category: event.target.value })}
          required
        >
          <option value="">Select category</option>
          {categories.map((category) => (
            <option key={category._id} value={category._id}>{category.name}</option>
          ))}
        </select>
        <label>
          Sizes JSON (peso prices)
          <textarea
            value={product.sizes}
            onChange={(event) => setProduct({ ...product, sizes: event.target.value })}
          />
        </label>
        <label>
          Add-ons JSON (peso prices)
          <textarea
            value={product.addOns}
            onChange={(event) => setProduct({ ...product, addOns: event.target.value })}
          />
        </label>
        <label>
          Hot
          <input
            type="checkbox"
            checked={product.temperatureOptions.includes("hot")}
            onChange={(event) => setProduct({
              ...product,
              temperatureOptions: event.target.checked
                ? [...product.temperatureOptions, "hot"]
                : product.temperatureOptions.filter((value) => value !== "hot"),
            })}
          />
        </label>
        <label>
          Iced
          <input
            type="checkbox"
            checked={product.temperatureOptions.includes("iced")}
            onChange={(event) => setProduct({
              ...product,
              temperatureOptions: event.target.checked
                ? [...product.temperatureOptions, "iced"]
                : product.temperatureOptions.filter((value) => value !== "iced"),
            })}
          />
        </label>
        <label>
          Available
          <input
            type="checkbox"
            checked={product.isAvailable}
            onChange={(event) => setProduct({ ...product, isAvailable: event.target.checked })}
          />
        </label>
        <button type="submit">{editingProductId ? "Save product" : "Add product"}</button>
        {editingProductId && (
          <button type="button" onClick={cancelProductEdit}>Cancel</button>
        )}
      </form>

      <h3>Products</h3>
      <ul>
        {products.map((item) => (
          <li key={item._id}>
            {item.name} - {item.category?.name || "Unknown"} -{" "}
            {item.isAvailable ? "Available" : "Unavailable"} -{" "}
            {item.isArchived ? "Archived" : "Active"}
            <button type="button" onClick={() => editProduct(item)}>Edit</button>
            <button type="button" onClick={() => setAvailability(item._id, !item.isAvailable)}>
              {item.isAvailable ? "Mark unavailable" : "Mark available"}
            </button>
            <button type="button" onClick={() => archiveProduct(item._id, !item.isArchived)}>
              {item.isArchived ? "Restore" : "Archive"}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function AdminPage({ session }) {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    username: "",
    password: "",
    role: "cashier",
  });

  async function loadUsers() {
    try {
      const data = await apiRequest("/api/users", {}, session.token);
      setUsers(data.users);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  useEffect(() => {
    loadUsers();
  }, [session.token]);

  async function submit(event) {
    event.preventDefault();
    try {
      await apiRequest("/api/users", {
        method: "POST",
        body: JSON.stringify(form),
      }, session.token);
      setForm({ name: "", username: "", password: "", role: "cashier" });
      await loadUsers();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function setActive(id, isActive) {
    try {
      await apiRequest(`/api/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive }),
      }, session.token);
      await loadUsers();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <section>
      <h1>Admin</h1>
      <h2>Staff accounts</h2>
      {error && <p role="alert">{error}</p>}
      <form onSubmit={submit}>
        <input
          aria-label="Name"
          placeholder="Name"
          value={form.name}
          onChange={(event) => setForm({ ...form, name: event.target.value })}
          required
        />
        <input
          aria-label="Username"
          placeholder="Username"
          value={form.username}
          onChange={(event) => setForm({ ...form, username: event.target.value })}
          required
        />
        <input
          aria-label="Password"
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={(event) => setForm({ ...form, password: event.target.value })}
          required
        />
        <select
          aria-label="Role"
          value={form.role}
          onChange={(event) => setForm({ ...form, role: event.target.value })}
        >
          <option value="cashier">Cashier</option>
          <option value="barista">Barista</option>
          <option value="admin">Admin</option>
        </select>
        <button type="submit">Add staff</button>
      </form>
      <ul>
        {users.map((user) => (
          <li key={user.id}>
            {user.name} ({user.username}) - {user.role} - {user.isActive ? "Active" : "Inactive"}
            {user.username !== session.user.username && (
              <button type="button" onClick={() => setActive(user.id, !user.isActive)}>
                {user.isActive ? "Deactivate" : "Activate"}
              </button>
            )}
          </li>
        ))}
      </ul>
      <CatalogManager session={session} />
    </section>
  );
}

function RolePage({ role }) {
  return (
    <section>
      <h1>{role === "cashier" ? "Cashier" : "Barista"} dashboard</h1>
      <p>This role route is available only to active {role} users.</p>
    </section>
  );
}

export default function App() {
  const [session, setSession] = useState(readSession);

  useEffect(() => {
    if (session) {
      localStorage.setItem("brewcode-session", JSON.stringify(session));
    } else {
      localStorage.removeItem("brewcode-session");
    }
  }, [session]);

  function logout() {
    setSession(null);
  }

  return (
    <BrowserRouter>
      <Layout session={session} onLogout={logout}>
        <Routes>
          <Route path="/" element={<CustomerMenu />} />
          <Route
            path="/login"
            element={session ? <Navigate to={`/${session.user.role}`} replace /> : <LoginPage onLogin={setSession} />}
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute session={session} allowedRoles={["admin"]}>
                <AdminPage session={session} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cashier"
            element={
              <ProtectedRoute session={session} allowedRoles={["cashier"]}>
                <RolePage role="cashier" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/barista"
            element={
              <ProtectedRoute session={session} allowedRoles={["barista"]}>
                <RolePage role="barista" />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
