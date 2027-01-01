import { useEffect, useRef, useState } from "react";
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import CashierPage from "./CashierPage.jsx";
import BaristaQueue from "./BaristaQueue.jsx";
import { AdminVoidRequests } from "./VoidRequests.jsx";
import SalesReports from "./SalesReports.jsx";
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
  const isFormData = options.body instanceof FormData;
  const response = await fetch(path, {
    ...options,
    headers: {
      ...(!isFormData ? { "Content-Type": "application/json" } : {}),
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
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadMenu() {
    setLoading(true);
    setError("");
    try {
      const [menuData, settingsData] = await Promise.all([
        apiRequest("/api/menu"),
        apiRequest("/api/settings"),
      ]);
      setMenu(menuData);
      setSettings(settingsData.settings);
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

  useEffect(() => {
    if (!settings) return;
    const root = document.documentElement;
    root.style.setProperty("--primary-color", settings.primaryColor);
    root.style.setProperty("--accent-color", settings.accentColor);
    root.style.setProperty("--text-color", settings.textColor);
    root.style.setProperty("--background-color", settings.backgroundColor);
    root.style.setProperty(
      "--menu-background-image",
      settings.backgroundImage ? `url("${settings.backgroundImage}")` : "none",
    );
  }, [settings]);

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
          {menu.bestSellers.length > 0 && (
            <section className="menu-section" aria-labelledby="best-sellers-heading">
              <div className="menu-section-heading">
                <div>
                  <p className="menu-eyebrow">Customer favorites</p>
                  <h2 id="best-sellers-heading">Best sellers</h2>
                </div>
              </div>
              <div className="menu-product-grid">
                {menu.bestSellers.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>
            </section>
          )}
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
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const session = await apiRequest("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password }),
      });
      onLogin(session);
      navigate(`/${session.user.role}`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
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
        <button type="submit" disabled={submitting}>
          {submitting ? "Signing in..." : "Login"}
        </button>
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadCatalog() {
    setLoading(true);
    setError("");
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
    } finally {
      setLoading(false);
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
      {loading && <p role="status">Loading categories and products...</p>}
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
      {!loading && categories.length === 0 && (
        <p className="menu-message">No categories yet. Add a category to start your catalog.</p>
      )}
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
      {!loading && products.length === 0 && (
        <p className="menu-message">No products yet. Add a product to make it available for orders.</p>
      )}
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

const themePresets = [
  {
    name: "Original",
    primaryColor: "#35251f",
    accentColor: "#b96f43",
    textColor: "#302722",
    backgroundColor: "#f7f3ed",
  },
  {
    name: "Matcha",
    primaryColor: "#204d3b",
    accentColor: "#a8bb76",
    textColor: "#20352a",
    backgroundColor: "#f4f6e9",
  },
  {
    name: "Blueberry",
    primaryColor: "#32476d",
    accentColor: "#c38b65",
    textColor: "#28334a",
    backgroundColor: "#f1f3f8",
  },
];

function contrastRatio(foreground, background) {
  function luminance(hexColor) {
    const color = Number.parseInt(hexColor.slice(1), 16);
    const channels = [(color >> 16) & 255, (color >> 8) & 255, color & 255]
      .map((channel) => {
        const normalized = channel / 255;
        return normalized <= 0.04045
          ? normalized / 12.92
          : ((normalized + 0.055) / 1.055) ** 2.4;
      });
    return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
  }

  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

function MenuSettingsManager({ session }) {
  const [settings, setSettings] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [previewImage, setPreviewImage] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const previewObjectUrl = useRef("");
  const imageInput = useRef(null);

  useEffect(() => {
    let active = true;
    apiRequest("/api/settings")
      .then((data) => {
        if (active) setSettings(data.settings);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      });
    return () => {
      active = false;
      if (previewObjectUrl.current) URL.revokeObjectURL(previewObjectUrl.current);
    };
  }, []);

  function releaseImagePreview() {
    if (previewObjectUrl.current) {
      URL.revokeObjectURL(previewObjectUrl.current);
      previewObjectUrl.current = "";
    }
    setPreviewImage("");
  }

  function changeImage(event) {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;
    setError("");
    setStatus("");
    if (selectedFile.size > 2 * 1024 * 1024) {
      setImageFile(null);
      releaseImagePreview();
      event.target.value = "";
      setError("Choose an image that is 2 MB or smaller.");
      return;
    }
    if (previewObjectUrl.current) URL.revokeObjectURL(previewObjectUrl.current);
    const objectUrl = URL.createObjectURL(selectedFile);
    previewObjectUrl.current = objectUrl;
    setPreviewImage(objectUrl);
    setImageFile(selectedFile);
  }

  function applyPreset(preset) {
    setSettings((current) => ({ ...current, ...preset }));
    setStatus(`${preset.name} preset previewed. Save to apply it.`);
    setError("");
  }

  async function saveSettings(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setStatus("");
    try {
      const formData = new FormData();
      for (const field of ["primaryColor", "accentColor", "textColor", "backgroundColor"]) {
        formData.append(field, settings[field]);
      }
      if (imageFile) formData.append("backgroundImage", imageFile);
      const data = await apiRequest(
        "/api/settings",
        { method: "PUT", body: formData },
        session.token,
      );
      setSettings(data.settings);
      setImageFile(null);
      releaseImagePreview();
      if (imageInput.current) imageInput.current.value = "";
      setStatus("Menu settings saved.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function resetSettings() {
    setSaving(true);
    setError("");
    setStatus("");
    try {
      const data = await apiRequest(
        "/api/settings/reset",
        { method: "POST", body: JSON.stringify({}) },
        session.token,
      );
      setSettings(data.settings);
      setImageFile(null);
      releaseImagePreview();
      if (imageInput.current) imageInput.current.value = "";
      setStatus("Menu settings reset to the default theme.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  if (!settings) {
    return (
      <section className="settings-panel">
        <h2>Menu customization</h2>
        {error
          ? <p role="alert">{error}</p>
          : <p role="status">Loading menu settings...</p>}
      </section>
    );
  }

  const hasLowContrast = contrastRatio(settings.textColor, settings.backgroundColor) < 4.5;
  const previewStyle = {
    "--primary-color": settings.primaryColor,
    "--accent-color": settings.accentColor,
    "--text-color": settings.textColor,
    "--background-color": settings.backgroundColor,
    "--preview-background-image": previewImage
      ? `url("${previewImage}")`
      : settings.backgroundImage
        ? `url("${settings.backgroundImage}")`
        : "none",
  };

  return (
    <section className="settings-panel">
      <h2>Menu customization</h2>
      <form className="settings-form" onSubmit={saveSettings}>
        <div className="settings-color-grid">
          {[
            ["primaryColor", "Primary color"],
            ["accentColor", "Accent color"],
            ["textColor", "Text color"],
            ["backgroundColor", "Background color"],
          ].map(([field, label]) => (
            <label key={field}>
              {label}
              <input
                type="color"
                value={settings[field]}
                onChange={(event) => {
                  setSettings({ ...settings, [field]: event.target.value });
                  setStatus("");
                }}
              />
            </label>
          ))}
        </div>

        <fieldset className="theme-presets">
          <legend>Preset themes</legend>
          <div>
            {themePresets.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => applyPreset(preset)}
                disabled={saving}
              >
                {preset.name}
              </button>
            ))}
          </div>
        </fieldset>

        <label className="settings-image-input">
          Background image (JPG, PNG or WebP; up to 2 MB)
          <input
            ref={imageInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={changeImage}
          />
        </label>

        {hasLowContrast && (
          <p className="contrast-warning" role="status">
            Text and background contrast is low. Choose colors with a contrast ratio of at least 4.5:1.
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        {status && <p role="status">{status}</p>}

        <div className="settings-actions">
          <button type="submit" disabled={saving}>{saving ? "Saving..." : "Save settings"}</button>
          <button type="button" onClick={resetSettings} disabled={saving}>
            Reset to default
          </button>
        </div>
      </form>

      <div className="settings-preview" style={previewStyle} aria-label="Live menu preview">
        <div className="settings-preview-overlay">
          <p className="settings-preview-eyebrow">Live preview</p>
          <h3>Brew Code Coffee</h3>
          <span>Freshly brewed for you.</span>
          <div className="settings-preview-card">
            <strong>Sample latte</strong>
            <span>Regular · PHP 120.00</span>
          </div>
          <button type="button" tabIndex="-1">View menu</button>
        </div>
      </div>
    </section>
  );
}

function AdminPage({ session }) {
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [submittingUser, setSubmittingUser] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState("");
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    username: "",
    password: "",
    role: "cashier",
  });

  async function loadUsers() {
    setUsersLoading(true);
    setError("");
    try {
      const data = await apiRequest("/api/users", {}, session.token);
      setUsers(data.users);
      setError("");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUsersLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, [session.token]);

  async function submit(event) {
    event.preventDefault();
    setSubmittingUser(true);
    setError("");
    try {
      await apiRequest("/api/users", {
        method: "POST",
        body: JSON.stringify(form),
      }, session.token);
      setForm({ name: "", username: "", password: "", role: "cashier" });
      await loadUsers();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmittingUser(false);
    }
  }

  async function setActive(id, isActive) {
    setUpdatingUserId(id);
    setError("");
    try {
      await apiRequest(`/api/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive }),
      }, session.token);
      await loadUsers();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUpdatingUserId("");
    }
  }

  return (
    <section>
      <h1>Admin</h1>
      <h2>Staff accounts</h2>
      {error && <p role="alert">{error}</p>}
      {usersLoading && <p role="status">Loading staff accounts...</p>}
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
        <button type="submit" disabled={submittingUser}>
          {submittingUser ? "Adding staff..." : "Add staff"}
        </button>
      </form>
      {!usersLoading && users.length === 0 && (
        <p className="menu-message">No staff accounts found.</p>
      )}
      <ul>
        {users.map((user) => (
          <li key={user.id}>
            {user.name} ({user.username}) - {user.role} - {user.isActive ? "Active" : "Inactive"}
            {user.username !== session.user.username && (
              <button type="button" onClick={() => setActive(user.id, !user.isActive)}>
                {updatingUserId === user.id
                  ? "Updating..."
                  : user.isActive ? "Deactivate" : "Activate"}
              </button>
            )}
          </li>
        ))}
      </ul>
      <CatalogManager session={session} />
      <MenuSettingsManager session={session} />
      <AdminVoidRequests session={session} />
      <SalesReports session={session} />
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
                <CashierPage session={session} />
              </ProtectedRoute>
            }
          />
          <Route
            path="/barista"
            element={
              <ProtectedRoute session={session} allowedRoles={["barista"]}>
                <BaristaQueue session={session} />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
