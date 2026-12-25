import React from "react";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("Unhandled UI error:", error, info?.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main
          role="alert"
          style={{
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            padding: "24px",
            background: "#f5f7fb",
            color: "#12203a",
            fontFamily: "Inter, 'DM Sans', sans-serif",
            textAlign: "center",
          }}
        >
          <div style={{ maxWidth: "440px" }}>
            <h1 style={{ margin: "0 0 10px", fontSize: "22px" }}>Something went wrong</h1>
            <p style={{ margin: "0 0 18px", color: "#64748b", fontSize: "14px", lineHeight: 1.5 }}>
              Please refresh the page to continue. If the issue persists, contact the university administrator.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                minHeight: "40px",
                padding: "0 20px",
                border: 0,
                borderRadius: "8px",
                background: "#10244f",
                color: "#fff",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Reload page
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
