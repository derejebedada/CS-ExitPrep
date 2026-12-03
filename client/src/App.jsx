import { BrowserRouter, Routes, Route } from "react-router-dom";
import VerifyEmail from "./components/VerifyEmail";

import DashboardLayout from "./components/DashboardLayout";
import AdminDashboard from "./components/AdminDashboard";
import Login from "./components/Login";
import ResetPassword from "./components/ResetPassword";

import { AuthProvider, useAuth } from "./context/AuthContext";

import "./App.css";

function AppContent() {
  const { user, loading } = useAuth();

  // Wait until authentication is checked
  if (loading) {
    return <div>Checking your session...</div>;
  }

  // Show admin dashboard
  if (user?.role === "admin") {
    return <AdminDashboard />;
  }

  // Show student dashboard
  if (user) {
    return <DashboardLayout />;
  }

  // Show login when nobody is authenticated
  return <Login />;
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/reset-password/:token" element={<ResetPassword />} />

          <Route path="/verify-email/:token" element={<VerifyEmail />} />

          <Route path="*" element={<AppContent />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
