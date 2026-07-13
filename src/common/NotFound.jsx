import React from "react";
import { Link } from "react-router-dom";

export default function NotFound() {
  const isLoggedIn = Boolean(localStorage.getItem("token"));

  return (
    <section className="builder-page">
      <div className="card" style={{ textAlign: "center", padding: "48px 24px" }}>
        <p className="eyebrow">Error 404</p>
        <h2>Page not found</h2>
        <p>The page you're looking for doesn't exist or may have been moved.</p>
        <div className="actions" style={{ justifyContent: "center" }}>
          <Link to={isLoggedIn ? "/dashboard" : "/login"}>
            <button type="button">{isLoggedIn ? "Back to Dashboard" : "Go to Login"}</button>
          </Link>
        </div>
      </div>
    </section>
  );
}
