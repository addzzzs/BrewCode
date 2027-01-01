import { useEffect, useState } from "react";

const currency = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
});

function todayInManila() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function formatDateTime(value) {
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function SalesReports({ session }) {
  const [period, setPeriod] = useState("day");
  const [date, setDate] = useState(todayInManila);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadReport(event) {
    event?.preventDefault();
    setLoading(true);
    setError("");
    try {
      const query = new URLSearchParams({ period, date });
      const response = await fetch(`/api/reports/sales?${query}`, {
        headers: { Authorization: `Bearer ${session.token}` },
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || "Couldn't load the sales report.");
      setReport(body);
    } catch (requestError) {
      setReport(null);
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReport();
  }, [session.token]);

  return (
    <section className="sales-report">
      <h2>Sales reports</h2>
      <form className="sales-report-filters" onSubmit={loadReport}>
        <label>
          Period
          <select value={period} onChange={(event) => setPeriod(event.target.value)}>
            <option value="day">Day</option>
            <option value="week">Week (Monday to Sunday)</option>
            <option value="month">Month</option>
            <option value="year">Year</option>
            <option value="date">Specific date</option>
          </select>
        </label>
        <label>
          Date
          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            required
          />
        </label>
        <button type="submit" disabled={loading}>
          {loading ? "Loading report..." : "Run report"}
        </button>
      </form>
      {error && <p className="sales-report-error" role="alert">{error}</p>}
      {loading && <p role="status">Loading sales report...</p>}
      {!loading && report && (
        <>
          <p className="sales-report-range">
            {formatDateTime(report.range.start)} – {formatDateTime(report.range.end)}
          </p>
          <div className="sales-report-summary">
            <article>
              <span>Total sales</span>
              <strong>{currency.format(report.totalSales / 100)}</strong>
            </article>
            <article>
              <span>Orders</span>
              <strong>{report.orderCount}</strong>
            </article>
          </div>
          <h3>Top products</h3>
          {report.topProducts.length === 0 ? (
            <p className="menu-message">No sales were recorded in this period.</p>
          ) : (
            <ol className="sales-report-products">
              {report.topProducts.map((product) => (
                <li key={product.productId}>
                  <strong>{product.name}</strong>
                  <span>{product.quantity} sold</span>
                  <span>{currency.format(product.sales / 100)}</span>
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </section>
  );
}
