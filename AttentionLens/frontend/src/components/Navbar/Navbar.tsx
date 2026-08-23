// src/components/Navbar/Navbar.tsx
// Top navigation bar with Dashboard link, Features dropdown, and privacy badge.

import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Shield, LayoutDashboard, Brain, Settings, Wallet, Sun, Moon } from "lucide-react";
import "./Navbar.css";

export function Navbar() {
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isLightMode, setIsLightMode] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Initialize theme based on preference or local storage
  useEffect(() => {
    const savedTheme = localStorage.getItem("theme");
    if (savedTheme === "light") {
      setIsLightMode(true);
      document.documentElement.classList.add("light-mode");
    } else {
      setIsLightMode(false);
      document.documentElement.classList.remove("light-mode");
    }
  }, []);

  const toggleTheme = () => {
    setIsLightMode(!isLightMode);
    if (!isLightMode) {
      document.documentElement.classList.add("light-mode");
      localStorage.setItem("theme", "light");
    } else {
      document.documentElement.classList.remove("light-mode");
      localStorage.setItem("theme", "dark");
    }
  };

  return (
    <header className="navbar glass-card" style={{ 
      margin: "16px auto", 
      maxWidth: "1200px", 
      borderRadius: "100px", 
      padding: "8px 24px",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      border: "1px solid var(--border-default)"
    }}>
      <div className="navbar-inner" style={{ display: "flex", width: "100%", justifyContent: "space-between", alignItems: "center" }}>
        {/* Brand with custom SVG eye logo */}
        <Link to="/" className="navbar-brand" style={{ display: "flex", alignItems: "center", gap: "10px", textDecoration: "none" }}>
          <svg width="40" height="40" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="50" cy="50" r="45" stroke="var(--text-primary)" strokeWidth="6" fill="var(--bg-surface)" />
            <path d="M25 50C25 50 35 32 50 32C65 32 75 50 75 50C75 50 65 68 50 68C35 68 25 50 25 50Z" stroke="var(--text-primary)" strokeWidth="5" strokeLinejoin="round"/>
            <circle cx="50" cy="50" r="14" fill="#ff1493" stroke="var(--text-primary)" strokeWidth="3" />
            <circle cx="50" cy="50" r="6" fill="var(--text-primary)" />
            <path d="M50 18V26" stroke="var(--text-primary)" strokeWidth="4" strokeLinecap="round"/>
            <path d="M33 23L37 28" stroke="var(--text-primary)" strokeWidth="4" strokeLinecap="round"/>
            <path d="M67 23L63 28" stroke="var(--text-primary)" strokeWidth="4" strokeLinecap="round"/>
          </svg>
          <span className="navbar-brand-text" style={{ fontSize: "1.3rem", fontWeight: 800, color: "var(--text-primary)" }}>AttentionLens</span>
        </Link>

        {/* Nav links (Dashboard, Statement, Insights, Settings) */}
        <nav className="navbar-links" style={{ display: "flex", gap: "28px", alignItems: "center" }}>
          <Link
            to="/"
            className={`navbar-link ${location.pathname === "/" ? "active" : ""}`}
            style={{ 
              display: "flex", alignItems: "center", gap: "8px", 
              color: location.pathname === "/" ? "var(--accent-pink)" : "var(--text-secondary)",
              fontWeight: location.pathname === "/" ? 700 : 500,
              textDecoration: "none",
              transition: "color 0.2s"
            }}
          >
            <LayoutDashboard size={16} />
            Dashboard
          </Link>

          <Link
            to="/statement"
            className={`navbar-link ${location.pathname === "/statement" ? "active" : ""}`}
            style={{ 
              display: "flex", alignItems: "center", gap: "8px", 
              color: location.pathname === "/statement" ? "var(--accent-pink)" : "var(--text-secondary)",
              fontWeight: location.pathname === "/statement" ? 700 : 500,
              textDecoration: "none",
              transition: "color 0.2s"
            }}
          >
            <Wallet size={16} />
            Statement
          </Link>

          <Link
            to="/insights"
            className={`navbar-link ${location.pathname === "/insights" ? "active" : ""}`}
            style={{ 
              display: "flex", alignItems: "center", gap: "8px", 
              color: location.pathname === "/insights" ? "var(--accent-pink)" : "var(--text-secondary)",
              fontWeight: location.pathname === "/insights" ? 700 : 500,
              textDecoration: "none",
              transition: "color 0.2s"
            }}
          >
            <Brain size={16} />
            Insights
          </Link>

          <Link
            to="/settings"
            className={`navbar-link ${location.pathname === "/settings" ? "active" : ""}`}
            style={{ 
              display: "flex", alignItems: "center", gap: "8px", 
              color: location.pathname === "/settings" ? "var(--accent-pink)" : "var(--text-secondary)",
              fontWeight: location.pathname === "/settings" ? 700 : 500,
              textDecoration: "none",
              transition: "color 0.2s"
            }}
          >
            <Settings size={16} />
            Settings
          </Link>
        </nav>

        {/* Right Actions */}
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <button onClick={toggleTheme} style={{
            background: "none", border: "none", cursor: "pointer", 
            color: "var(--text-secondary)", display: "flex", alignItems: "center"
          }}>
            {isLightMode ? <Moon size={20} /> : <Sun size={20} />}
          </button>
          
          <div className="navbar-badge" style={{
            display: "flex", alignItems: "center", gap: "6px",
            background: "rgba(0, 212, 170, 0.1)", color: "var(--accent-teal)",
            padding: "4px 12px", borderRadius: "20px", fontSize: "0.75rem", fontWeight: 600
          }}>
            <Shield size={12} style={{ filter: "drop-shadow(0 0 4px var(--glow-teal))" }} />
            <span>100% Offline</span>
          </div>
        </div>
      </div>
    </header>
  );
}
