"use client";

export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", minHeight: "100svh", placeItems: "center", margin: 0 }}>
        <div role="alert" style={{ maxWidth: 420, textAlign: "center", padding: 24 }}>
          <h1 style={{ fontSize: 22, margin: "0 0 8px" }}>Kora CX hit a problem.</h1>
          <p style={{ color: "#68777a", fontSize: 14 }}>
            Please try again. {error.digest ? `Reference: ${error.digest}` : ""}
          </p>
          <button onClick={() => retry()} style={{ marginTop: 12, padding: "10px 16px", borderRadius: 8, border: 0, background: "#17232b", color: "#fff", cursor: "pointer" }}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
