import React, { Suspense, lazy } from "react";
import ReactDOM from "react-dom/client";
import "./styles/index.css";

if (typeof window !== "undefined" && window.visualViewport) {
  const syncPinchZoom = () => {
    document.documentElement.classList.toggle(
      "is-pinch-zoomed",
      (window.visualViewport?.scale ?? 1) > 1.01
    );
  };
  syncPinchZoom();
  window.visualViewport.addEventListener("resize", syncPinchZoom);
}

import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import LandingPage from "@landing/LandingPage";

const Maintenance = lazy(() => import("@landing/Maintenance"));
const PortalEntry = lazy(() => import("./PortalEntry"));

const maintenance = false;

class Full extends React.Component {
  render() {
    return (
      <Router>
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm text-gray-500">Loading...</div>}>
          <Routes>
            <Route path="/" element={<LandingPage maintenance={maintenance} />} />
            <Route path="/member" element={<PortalEntry route="member" />} />
            <Route path="/login" element={<PortalEntry route="login" />} />
            <Route path="/signup" element={<PortalEntry route="signup" />} />
            <Route path="/newuser" element={<PortalEntry route="newuser" />} />
            <Route path="/maintenance" element={<Maintenance />} />
          </Routes>
        </Suspense>
      </Router>
    );
  }
}

const root = ReactDOM.createRoot(
  document.getElementById("root") as HTMLElement
);
root.render(<Full />);
