// src/components/Navbar/Navbar.tsx
// Top navigation bar with Dashboard link, Features dropdown, and privacy badge.

import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Shield, ChevronDown, BarChart3, LayoutDashboard, ClipboardList, Brain } from "lucide-react";
import "./Navbar.css";

export function Navbar() {
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const isAnalytics = location.pathname === "/analytics";
  const isBlueprint = location.pathname === "/blueprint";
  const isInsights = location.pathname === "/insights";
  const isFeature = isAnalytics || isBlueprint || isInsights;

  return (
    <header className="navbar">
      <div className="navbar-inner">
        {/* Brand */}
        <Link to="/" className="navbar-brand">
          <span style={{ fontSize: "1.3rem" }}>🔍</span>
          <span className="navbar-brand-text">AttentionLens</span>
        </Link>

        {/* Nav links */}
        <nav className="navbar-links">
          <Link
            to="/"
            className={`navbar-link ${location.pathname === "/" ? "active" : ""}`}
          >
            <LayoutDashboard size={14} />
            Dashboard
          </Link>

          {/* Features dropdown */}
          <div className="navbar-dropdown" ref={dropdownRef}>
            <button
              className={`navbar-link ${isFeature ? "active" : ""}`}
              onClick={() => setDropdownOpen((o) => !o)}
            >
              Features
              <ChevronDown
                size={12}
                style={{
                  transition: "transform 0.2s ease",
                  transform: dropdownOpen ? "rotate(180deg)" : "rotate(0deg)",
                }}
              />
            </button>

            {dropdownOpen && (
              <div className="navbar-dropdown-menu">
                <Link
                  to="/analytics"
                  className={`navbar-dropdown-item ${isAnalytics ? "active" : ""}`}
                  onClick={() => setDropdownOpen(false)}
                >
                  <BarChart3 size={14} />
                  Analytics
                </Link>
                <Link
                  to="/blueprint"
                  className={`navbar-dropdown-item ${isBlueprint ? "active" : ""}`}
                  onClick={() => setDropdownOpen(false)}
                >
                  <ClipboardList size={14} />
                  Blueprint
                </Link>
                <Link
                  to="/insights"
                  className={`navbar-dropdown-item ${isInsights ? "active" : ""}`}
                  onClick={() => setDropdownOpen(false)}
                >
                  <Brain size={14} />
                  Insights
                </Link>
              </div>
            )}
          </div>
        </nav>

        {/* Right badge */}
        <div className="navbar-badge">
          <Shield size={11} style={{ filter: "drop-shadow(0 0 4px var(--glow-teal))" }} />
          <span>100% Offline</span>
        </div>
      </div>
    </header>
  );
}
