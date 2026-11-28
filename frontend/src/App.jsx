import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import HomePage from "./HomePage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import ForgotPasswordPage from "./pages/ForgotPasswordPage.jsx";
import RequestPage from "./pages/RequestPage.jsx";
import RequestDetailsPage from "./pages/RequestDetailsPage.jsx";
import TechnicianDashboard from "./pages/TechnicianDashboard.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import CustomerDashboard from "./pages/CustomerDashboard.jsx";
import ServiceHistoryPage from "./pages/ServiceHistoryPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import AcceptInvitePage from "./pages/AcceptInvitePage.jsx";

import ProtectedRoute from "./components/ProtectedRoute.jsx";
import GuestRoute from "./components/GuestRoute.jsx";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public homepage */}
        <Route path="/" element={<HomePage />} />

        {/* Login and registration for guests */}
        <Route
          path="/login"
          element={
            <GuestRoute>
              <LoginPage />
            </GuestRoute>
          }
        />

        <Route
          path="/register"
          element={
            <GuestRoute>
              <RegisterPage />
            </GuestRoute>
          }
        />

        <Route
          path="/forgot-password"
          element={
            <GuestRoute>
              <ForgotPasswordPage />
            </GuestRoute>
          }
        />

        {/* Technician email invitation acceptance */}
        <Route path="/technician/accept-invite" element={<AcceptInvitePage />} />
        <Route path="/accept-invite" element={<AcceptInvitePage />} />

        {/* Customer-only pages */}
        <Route element={<ProtectedRoute allowedRoles={["customer"]} />}>
          <Route path="/customer/dashboard" element={<CustomerDashboard />} />
          <Route path="/request" element={<RequestPage />} />
          <Route path="/request/:id" element={<RequestDetailsPage />} />
          <Route path="/history" element={<ServiceHistoryPage />} />
        </Route>

        {/* Technician-only pages */}
        <Route element={<ProtectedRoute allowedRoles={["technician"]} />}>
          <Route
            path="/technician/dashboard"
            element={<TechnicianDashboard />}
          />
        </Route>

        {/* Admin-only pages */}
        <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
        </Route>

        {/* Authenticated user profile page (All roles) */}
        <Route
          element={
            <ProtectedRoute allowedRoles={["customer", "technician", "admin"]} />
          }
        >
          <Route path="/profile" element={<ProfilePage />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
