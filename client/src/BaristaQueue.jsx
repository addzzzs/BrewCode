import { useEffect, useRef, useState } from "react";

const NEXT_ACTION = {
  Pending: "Start preparing",
  Preparing: "Mark ready",
  Ready: "Complete order",
};

async function queueRequest(path, token, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body.message || "Queue request failed.");
    error.status = response.status;
    throw error;
  }
  return body;
}

function localTime(date) {
  return new Date(date).toLocaleTimeString("en-PH", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function BaristaQueue({ session }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [connectionLost, setConnectionLost] = useState(false);
  const [error, setError] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState("");
  const activeRequests = useRef(new Set());
  const isMounted = useRef(false);

  useEffect(() => {
    let active = true;
    let timer;
    isMounted.current = true;

    async function pollQueue() {
      const controller = new AbortController();
      activeRequests.current.add(controller);
      try {
        const data = await queueRequest(
          "/api/orders/queue",
          session.token,
          { signal: controller.signal },
        );
        if (!active) return;
        setOrders(data.orders);
        setConnectionLost(false);
        setError("");
      } catch (requestError) {
        if (!active || requestError.name === "AbortError") return;
        if (!requestError.status || requestError.status >= 500) {
          setConnectionLost(true);
          setError("");
        } else {
          setError(requestError.message);
        }
      } finally {
        activeRequests.current.delete(controller);
        if (active) {
          setLoading(false);
          timer = window.setTimeout(pollQueue, 5000);
        }
      }
    }

    pollQueue();
    return () => {
      active = false;
      isMounted.current = false;
      window.clearTimeout(timer);
      for (const controller of activeRequests.current) controller.abort();
      activeRequests.current.clear();
    };
  }, [session.token]);

  async function advanceOrder(order) {
    const nextStatus = order.status === "Pending"
      ? "Preparing"
      : order.status === "Preparing"
        ? "Ready"
        : "Completed";
    const controller = new AbortController();
    activeRequests.current.add(controller);
    setUpdatingOrderId(order.id);
    setError("");
    try {
      const data = await queueRequest(
        `/api/orders/${order.id}/status`,
        session.token,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ expectedStatus: order.status, status: nextStatus }),
          signal: controller.signal,
        },
      );
      setConnectionLost(false);
      setOrders((current) => {
        if (data.order.status === "Completed") {
          return current.filter((item) => item.id !== order.id);
        }
        return current.map((item) => item.id === order.id ? data.order : item);
      });
    } catch (requestError) {
      if (requestError.name !== "AbortError") {
        if (!requestError.status || requestError.status >= 500) {
          setConnectionLost(true);
        } else {
          setError(requestError.message);
        }
      }
    } finally {
      activeRequests.current.delete(controller);
      if (isMounted.current) setUpdatingOrderId("");
    }
  }

  return (
    <section className="barista-queue">
      <header className="barista-queue-heading">
        <div>
          <p className="menu-eyebrow">Live orders</p>
          <h1>Barista queue</h1>
        </div>
        <p>Refreshes every 5 seconds</p>
      </header>

      {connectionLost && (
        <p className="queue-connection-warning" role="alert">
          Connection to the order queue was lost. Reconnecting automatically...
        </p>
      )}
      {error && <p className="queue-error" role="alert">{error}</p>}
      {loading && <p role="status">Loading active orders...</p>}
      {!loading && !connectionLost && !error && orders.length === 0 && (
        <p className="menu-message">There are no active orders.</p>
      )}

      <div className="barista-order-list" aria-live="polite">
        {orders.map((order) => (
          <article className="barista-order" key={order.id}>
            <header>
              <div>
                <p className="menu-eyebrow">Order #{String(order.orderNumber).padStart(6, "0")}</p>
                <h2>{order.status}</h2>
              </div>
              <time dateTime={order.createdAt}>{localTime(order.createdAt)}</time>
            </header>
            <ul>
              {order.items.map((item, index) => (
                <li key={`${item.name}-${index}`}>
                  <strong>{item.quantity} × {item.name}</strong>
                  <span>{item.size} · {item.temperature === "iced" ? "Iced" : "Hot"}</span>
                  {item.addOns.length > 0 && (
                    <span>Add-ons: {item.addOns.map((addOn) => addOn.name).join(", ")}</span>
                  )}
                  {item.notes && <span className="barista-item-notes">Notes: {item.notes}</span>}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => advanceOrder(order)}
              disabled={Boolean(updatingOrderId)}
            >
              {updatingOrderId === order.id ? "Updating..." : NEXT_ACTION[order.status]}
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}
