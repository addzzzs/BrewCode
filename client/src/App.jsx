import { useEffect, useState } from "react";

export default function App() {
  const [apiStatus, setApiStatus] = useState("Checking API...");

  useEffect(() => {
    let active = true;

    fetch("/api/health")
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Health check returned ${response.status}`);
        }
        return response.json();
      })
      .then((data) => {
        if (active) {
          setApiStatus(`API ${data.status}`);
        }
      })
      .catch((error) => {
        if (active) {
          setApiStatus(`API unavailable: ${error.message}`);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <main>
      <h1>Brew Code</h1>
      <p>Coffee shop point of sale</p>
      <p role="status">{apiStatus}</p>
    </main>
  );
}
