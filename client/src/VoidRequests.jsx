import { useEffect, useState } from "react";

async function voidApi(path, token, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || "Void request failed.");
  return body;
}

export function CashierVoidRequests({ session }) {
  const [orders, setOrders] = useState([]);
  const [reasons, setReasons] = useState({});
  const [loading, setLoading] = useState(true);
  const [submittingId, setSubmittingId] = useState("");
  const [error, setError] = useState("");

  async function loadOrders() {
    setLoading(true);
    setError("");
    try {
      const data = await voidApi("/api/orders/mine", session.token);
      setOrders(data.orders);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, [session.token]);

  async function requestVoid(event, order) {
    event.preventDefault();
    setSubmittingId(order.id);
    setError("");
    try {
      const data = await voidApi(
        `/api/orders/${order.id}/void-requests`,
        session.token,
        {
          method: "POST",
          body: JSON.stringify({
            reason: reasons[order.id] || "",
            expectedStatus: order.status,
          }),
        },
      );
      setOrders((current) => current.map((item) => (
        item.id === order.id ? data.order : item
      )));
      setReasons((current) => ({ ...current, [order.id]: "" }));
    } catch (requestError) {
      setError(requestError.message);
      if (requestError.message.includes("changed")) await loadOrders();
    } finally {
      setSubmittingId("");
    }
  }

  return (
    <section className="void-management">
      <header>
        <h2>Recent orders and void requests</h2>
        <button type="button" onClick={loadOrders} disabled={loading}>
          {loading ? "Loading..." : "Refresh orders"}
        </button>
      </header>
      {error && <p className="void-error" role="alert">{error}</p>}
      {loading && <p role="status">Loading your recent orders...</p>}
      {!loading && orders.length === 0 && (
        <p className="menu-message">You have no recent orders.</p>
      )}
      <div className="void-order-list">
        {orders.map((order) => (
          <article className="void-order" key={order.id}>
            <div>
              <strong>Order #{String(order.orderNumber).padStart(6, "0")}</strong>
              <span>Status: {order.status}</span>
              {order.requestStatus && (
                <span>Void request: {order.requestStatus}</span>
              )}
              {order.requestStatus && <span>Reason: {order.reason}</span>}
            </div>
            {order.status !== "Voided" && order.requestStatus !== "Pending" && (
              <form onSubmit={(event) => requestVoid(event, order)}>
                <label>
                  Reason for void request
                  <input
                    value={reasons[order.id] || ""}
                    maxLength="500"
                    onChange={(event) => setReasons((current) => ({
                      ...current,
                      [order.id]: event.target.value,
                    }))}
                    required
                  />
                </label>
                <button type="submit" disabled={Boolean(submittingId)}>
                  {submittingId === order.id ? "Sending..." : "Request void"}
                </button>
              </form>
            )}
            {order.requestStatus === "Pending" && <p>Awaiting admin review.</p>}
            {order.requestStatus === "Approved" && <p>This order was voided.</p>}
          </article>
        ))}
      </div>
    </section>
  );
}

export function AdminVoidRequests({ session }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewingId, setReviewingId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadRequests() {
    setLoading(true);
    setError("");
    try {
      const data = await voidApi("/api/orders/void-requests", session.token);
      setRequests(data.requests);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRequests();
  }, [session.token]);

  async function review(order, decision) {
    setReviewingId(order.id);
    setError("");
    setMessage("");
    try {
      await voidApi(
        `/api/orders/${order.id}/void-review`,
        session.token,
        {
          method: "PATCH",
          body: JSON.stringify({ decision }),
        },
      );
      setRequests((current) => current.filter((item) => item.id !== order.id));
      setMessage(`Order #${String(order.orderNumber).padStart(6, "0")} ${decision === "approve" ? "voided" : "rejected"}.`);
    } catch (requestError) {
      setError(requestError.message);
      if (requestError.message.includes("already been reviewed")) await loadRequests();
    } finally {
      setReviewingId("");
    }
  }

  return (
    <section className="void-management">
      <header>
        <h2>Void requests</h2>
        <button type="button" onClick={loadRequests} disabled={loading}>
          {loading ? "Loading..." : "Refresh requests"}
        </button>
      </header>
      {error && <p className="void-error" role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      {loading && <p role="status">Loading pending void requests...</p>}
      {!loading && requests.length === 0 && (
        <p className="menu-message">There are no pending void requests.</p>
      )}
      <div className="void-order-list">
        {requests.map((order) => (
          <article className="void-order" key={order.id}>
            <div>
              <strong>Order #{String(order.orderNumber).padStart(6, "0")}</strong>
              <span>Order status: {order.status}</span>
              <span>Reason: {order.reason}</span>
              <time dateTime={order.requestedAt}>
                Requested {new Date(order.requestedAt).toLocaleString("en-PH")}
              </time>
            </div>
            <div className="void-review-actions">
              <button
                type="button"
                onClick={() => review(order, "approve")}
                disabled={Boolean(reviewingId)}
              >
                {reviewingId === order.id ? "Reviewing..." : "Approve void"}
              </button>
              <button
                type="button"
                onClick={() => review(order, "reject")}
                disabled={Boolean(reviewingId)}
              >
                Reject
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
