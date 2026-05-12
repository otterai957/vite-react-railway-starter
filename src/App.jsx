import { useState } from 'react';
import './App.css';

export default function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function callApi() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/hello');
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        throw new Error(
          `API returned ${res.status} as ${ct || 'unknown content-type'}. ` +
          `The server may not be running or the route is wrong.`
        );
      }
      const json = await res.json();
      setData(json);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app">
      <div className="grid-bg" aria-hidden="true" />
      <main className="container">
        <header className="header">
          <span className="tag">vite · react · express · railway</span>
          <h1>Starter</h1>
          <p className="subtitle">
            One container. One URL. <code>/</code> serves the React app,
            <code>/api/*</code> serves JSON.
          </p>
        </header>

        <section className="panel">
          <div className="panel-head">
            <span className="dot" />
            <span className="panel-title">GET /api/hello</span>
          </div>
          <button
            onClick={callApi}
            disabled={loading}
            className="btn"
          >
            {loading ? 'Calling...' : 'Call API'}
          </button>

          {data && (
            <pre className="output">
{JSON.stringify(data, null, 2)}
            </pre>
          )}

          {error && (
            <div className="error">
              <strong>Error:</strong> {error}
            </div>
          )}
        </section>

        <footer className="footer">
          <a href="/api/health" target="_blank" rel="noreferrer">
            /api/health
          </a>
          <span className="sep">·</span>
          <a href="/api/hello" target="_blank" rel="noreferrer">
            /api/hello
          </a>
          <span className="sep">·</span>
          <span>edit <code>server/index.js</code> to add routes</span>
        </footer>
      </main>
    </div>
  );
}
