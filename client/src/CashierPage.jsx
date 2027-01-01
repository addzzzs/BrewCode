import { useEffect, useRef, useState } from "react";

const currency = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});

function pesosToCentavos(value) {
  const text = String(value).trim();
  if (!/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/.test(text)) return null;
  const [pesos, decimal = ""] = text.split(".");
  const amount = Number(pesos) * 100 + Number(decimal.padEnd(2, "0"));
  return Number.isSafeInteger(amount) ? amount : null;
}

function formatMoney(centavos) {
  return currency.format(centavos / 100);
}

function newIdempotencyKey() {
  return globalThis.crypto?.randomUUID?.()
    || `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

async function loadProducts() {
  const response = await fetch("/api/menu");
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || "Couldn't load products.");
  return body.categories.flatMap((category) => category.products);
}

async function saveOrder(token, body) {
  const response = await fetch("/api/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || "Couldn't record the order.");
  return result.order;
}

export default function CashierPage({ session }) {
  const [products, setProducts] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [temperature, setTemperature] = useState("");
  const [selectedAddOns, setSelectedAddOns] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");
  const [cart, setCart] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [cashReceived, setCashReceived] = useState("");
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const idempotencyKey = useRef(newIdempotencyKey());
  const submitInProgress = useRef(false);

  async function refreshProducts() {
    setLoading(true);
    setError("");
    try {
      setProducts(await loadProducts());
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshProducts();
  }, []);

  const selectedProduct = products.find((product) => product._id === selectedProductId);
  useEffect(() => {
    if (!products.length) return;
    const product = products.find((item) => item._id === selectedProductId) || products[0];
    if (product._id !== selectedProductId) setSelectedProductId(product._id);
    if (!product.sizes.some((size) => size.name === selectedSize)) {
      setSelectedSize(product.sizes[0]?.name || "");
    }
    if (!product.temperatureOptions.includes(temperature)) {
      setTemperature(product.temperatureOptions[0] || "");
    }
    setSelectedAddOns([]);
  }, [products, selectedProductId]);

  const selectedSizeOption = selectedProduct?.sizes.find((size) => size.name === selectedSize);
  const selectedAddOnOptions = selectedProduct?.addOns.filter((addOn) =>
    selectedAddOns.includes(addOn.name),
  ) || [];
  const itemUnitPrice = selectedSizeOption
    ? pesosToCentavos(selectedSizeOption.price)
      + selectedAddOnOptions.reduce((sum, addOn) => sum + pesosToCentavos(addOn.price), 0)
    : 0;
  const cartTotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const cashReceivedCentavos = cashReceived === "" ? null : pesosToCentavos(cashReceived);
  const cashChange = cashReceivedCentavos !== null && cashReceivedCentavos >= cartTotal
    ? cashReceivedCentavos - cartTotal
    : null;

  function addItem(event) {
    event.preventDefault();
    if (!selectedProduct || !selectedSizeOption || !temperature) return;
    setCart((current) => [...current, {
      key: newIdempotencyKey(),
      productId: selectedProduct._id,
      name: selectedProduct.name,
      size: selectedSize,
      temperature,
      addOns: selectedAddOnOptions.map((addOn) => ({
        name: addOn.name,
        unitPrice: pesosToCentavos(addOn.price),
      })),
      unitPrice: itemUnitPrice,
      quantity: Number(quantity),
      notes: notes.trim(),
    }]);
    setQuantity(1);
    setNotes("");
    setSelectedAddOns([]);
  }

  function removeItem(key) {
    setCart((current) => current.filter((item) => item.key !== key));
  }

  async function submitOrder(event) {
    event.preventDefault();
    if (submitInProgress.current || cart.length === 0) return;
    submitInProgress.current = true;
    setSubmitting(true);
    setError("");
    try {
      const savedOrder = await saveOrder(session.token, {
        idempotencyKey: idempotencyKey.current,
        items: cart.map(({ productId, size, temperature: itemTemperature, addOns, quantity: itemQuantity, notes: itemNotes }) => ({
          productId,
          size,
          temperature: itemTemperature,
          addOns: addOns.map((addOn) => addOn.name),
          quantity: itemQuantity,
          notes: itemNotes,
        })),
        paymentMethod,
        ...(paymentMethod === "cash" ? { cashReceived: cashReceivedCentavos } : {}),
      });
      setOrder(savedOrder);
      setCart([]);
      setCashReceived("");
      idempotencyKey.current = newIdempotencyKey();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      submitInProgress.current = false;
      setSubmitting(false);
    }
  }

  function startNewOrder() {
    setOrder(null);
    setCart([]);
    setCashReceived("");
    setError("");
    idempotencyKey.current = newIdempotencyKey();
  }

  if (order) {
    return (
      <section className="cashier-page cashier-receipt">
        <div className="receipt-slip">
          <p className="receipt-eyebrow">Brew Code Coffee</p>
          <h1>Order slip #{String(order.orderNumber).padStart(6, "0")}</h1>
          <p>{new Date(order.createdAt).toLocaleString("en-PH")}</p>
          <p>Cashier: {session.user.name}</p>
          <div className="receipt-items">
            {order.items.map((item, index) => (
              <article className="receipt-item" key={`${item.productId}-${index}`}>
                <div className="receipt-item-heading">
                  <strong>{item.quantity} × {item.name} ({item.size})</strong>
                  <strong>{formatMoney(item.unitPrice * item.quantity)}</strong>
                </div>
                <p>{item.temperature === "iced" ? "Iced" : "Hot"}</p>
                {item.addOns.map((addOn) => (
                  <p key={addOn.name}>+ {addOn.name} ({formatMoney(addOn.unitPrice)})</p>
                ))}
                {item.notes && <p>Note: {item.notes}</p>}
              </article>
            ))}
          </div>
          <dl className="receipt-totals">
            <div><dt>Total</dt><dd>{formatMoney(order.total)}</dd></div>
            <div><dt>Payment</dt><dd>{order.paymentMethod.toUpperCase()}</dd></div>
            {order.cashReceived !== undefined && (
              <>
                <div><dt>Cash received</dt><dd>{formatMoney(order.cashReceived)}</dd></div>
                <div><dt>Change</dt><dd>{formatMoney(order.changeGiven)}</dd></div>
              </>
            )}
          </dl>
          <p className="receipt-disclaimer">Order slip, not an official invoice</p>
        </div>
        <div className="receipt-actions">
          <button type="button" onClick={() => window.print()}>Print order slip</button>
          <button type="button" onClick={startNewOrder}>Start new order</button>
        </div>
      </section>
    );
  }

  return (
    <section className="cashier-page">
      <header className="cashier-heading">
        <div>
          <p className="menu-eyebrow">Point of sale</p>
          <h1>New order</h1>
        </div>
        <button type="button" onClick={refreshProducts} disabled={loading}>
          {loading ? "Loading products..." : "Refresh products"}
        </button>
      </header>
      {error && <p className="cashier-error" role="alert">{error}</p>}
      {loading && <p role="status">Loading products...</p>}
      {!loading && products.length === 0 && (
        <p className="menu-message">No products are available in the catalog.</p>
      )}
      {!loading && products.length > 0 && (
        <>
          <form className="cashier-builder" onSubmit={addItem}>
            <label>
              Product
              <select
                value={selectedProduct?._id || ""}
                onChange={(event) => {
                  setSelectedProductId(event.target.value);
                  setSelectedSize("");
                  setTemperature("");
                  setSelectedAddOns([]);
                }}
                required
              >
                {products.map((product) => (
                  <option key={product._id} value={product._id} disabled={!product.isAvailable}>
                    {product.name}{product.isAvailable ? "" : " (Unavailable)"}
                  </option>
                ))}
              </select>
            </label>
            {selectedProduct && (
              <>
                <label>
                  Size
                  <select value={selectedSize} onChange={(event) => setSelectedSize(event.target.value)}>
                    {selectedProduct.sizes.map((size) => (
                      <option key={size.name} value={size.name}>
                        {size.name} - {formatMoney(pesosToCentavos(size.price))}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Temperature
                  <select value={temperature} onChange={(event) => setTemperature(event.target.value)}>
                    {selectedProduct.temperatureOptions.map((option) => (
                      <option key={option} value={option}>{option === "iced" ? "Iced" : "Hot"}</option>
                    ))}
                  </select>
                </label>
                {selectedProduct.addOns.length > 0 && (
                  <fieldset className="cashier-addons">
                    <legend>Add-ons</legend>
                    {selectedProduct.addOns.map((addOn) => (
                      <label key={addOn.name}>
                        <input
                          type="checkbox"
                          checked={selectedAddOns.includes(addOn.name)}
                          onChange={(event) => setSelectedAddOns((current) =>
                            event.target.checked
                              ? [...current, addOn.name]
                              : current.filter((name) => name !== addOn.name),
                          )}
                        />
                        {addOn.name} (+{formatMoney(pesosToCentavos(addOn.price))})
                      </label>
                    ))}
                  </fieldset>
                )}
              </>
            )}
            <label>
              Quantity
              <input
                type="number"
                min="1"
                max="99"
                step="1"
                value={quantity}
                onChange={(event) => setQuantity(Number(event.target.value))}
                required
              />
            </label>
            <label>
              Notes
              <textarea
                maxLength="500"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </label>
            <p className="cashier-line-total">
              Item estimate: {formatMoney(itemUnitPrice * Number(quantity))}
            </p>
            <button type="submit" disabled={!selectedProduct?.isAvailable || !selectedSizeOption}>
              Add item
            </button>
          </form>

          <section className="cashier-cart" aria-labelledby="order-items-heading">
            <h2 id="order-items-heading">Order items</h2>
            {cart.length === 0 ? (
              <p>Add products to start an order.</p>
            ) : (
              <ul>
                {cart.map((item) => (
                  <li key={item.key}>
                    <div>
                      <strong>{item.quantity} × {item.name} ({item.size})</strong>
                      <span>{item.temperature === "iced" ? "Iced" : "Hot"}{item.addOns.length
                        ? ` · ${item.addOns.map((addOn) => addOn.name).join(", ")}`
                        : ""}</span>
                      {item.notes && <span>Note: {item.notes}</span>}
                    </div>
                    <strong>{formatMoney(item.unitPrice * item.quantity)}</strong>
                    <button type="button" onClick={() => removeItem(item.key)}>Remove</button>
                  </li>
                ))}
              </ul>
            )}
            <p className="cashier-total">Estimated total: {formatMoney(cartTotal)}</p>
          </section>

          <form className="cashier-payment" onSubmit={submitOrder}>
            <h2>Record payment</h2>
            <label>
              Payment method
              <select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
                <option value="cash">Cash</option>
                <option value="gcash">GCash</option>
                <option value="maya">Maya</option>
              </select>
            </label>
            {paymentMethod === "cash" && (
              <>
                <label>
                  Cash received (PHP)
                  <input
                    inputMode="decimal"
                    value={cashReceived}
                    onChange={(event) => setCashReceived(event.target.value)}
                    required
                  />
                </label>
                {cashChange !== null
                  ? <p>Change: <strong>{formatMoney(cashChange)}</strong></p>
                  : cashReceived && <p className="cashier-error">Cash received must cover the estimated total.</p>}
              </>
            )}
            <button
              type="submit"
              disabled={submitting || cart.length === 0 || (
                paymentMethod === "cash" &&
                (cashReceivedCentavos === null || cashChange === null)
              )}
            >
              {submitting ? "Recording payment..." : "Record payment and create order"}
            </button>
            <p>The server verifies availability and calculates the final total.</p>
          </form>
        </>
      )}
    </section>
  );
}
