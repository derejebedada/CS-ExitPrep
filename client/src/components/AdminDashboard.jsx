import { useEffect, useState } from "react";
import LoadingScreen from "./LoadingScreen";
import AdminAnalytics from "./AdminAnalytics";
import AdminSettings from "./AdminSettings";
import AdminQuestions from "./AdminQuestions";
import AdminStudents from "./AdminStudents";
import { getAdminStatistics } from "../services/api";
import { useAuth } from "../context/AuthContext";
import AdminSidebar from "./AdminSidebar";
import "./AdminDashboard.css";
import AdminLearningMaterials from "./AdminLearningMaterials";
import AdminAIQuestionReview from "./AdminAIQuestionReview";
import AdminExamManagement from "./AdminExamManagement";

function AdminDashboard() {
  const { user, logout } = useAuth();

  // Dashboard statistics
  const [statistics, setStatistics] = useState({
    totalStudents: 0,
    totalQuestions: 0,
    publishedQuestions: 0,
    pendingQuestions: 0,
    totalAttempts: 0,
  });

  // Statistics loading and error states
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState("");

  // Sidebar and navigation states
  const [activePage, setActivePage] = useState("Overview");
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  // Load real statistics from MongoDB
  const loadStatistics = async () => {
    try {
      setStatsLoading(true);
      setStatsError("");

      const data = await getAdminStatistics();

      setStatistics(data.statistics);
    } catch (error) {
      setStatsError(error.message);
    } finally {
      setStatsLoading(false);
    }
  };

  // Load statistics when dashboard opens
  useEffect(() => {
    loadStatistics();
  }, []);

  // Detect screen size changes
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth <= 768;

      setIsMobile(mobile);

      if (!mobile) {
        setMobileOpen(false);
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  // Handle sidebar navigation
  const handleNavigation = (page) => {
    setActivePage(page);

    if (isMobile) {
      setMobileOpen(false);
    }
  };

  // Render selected dashboard page
  const renderPage = () => {
    switch (activePage) {
      case "Overview":
        return (
          <>
            <h2>Dashboard Overview</h2>
            <p>Monitor your CS ExitPrep platform.</p>

            {statsLoading ? (
              <LoadingScreen
                title="Loading administrator dashboard..."
                message="Retrieving platform statistics and activity."
              />
            ) : statsError ? (
              <p className="admin-error">{statsError}</p>
            ) : (
              <div className="admin-stats-grid">
                <div className="admin-stat-card">
                  <h3>Total Students</h3>
                  <strong>{statistics.totalStudents}</strong>
                </div>

                <div className="admin-stat-card">
                  <h3>Total Questions</h3>
                  <strong>{statistics.totalQuestions}</strong>
                </div>

                <div className="admin-stat-card">
                  <h3>Published Questions</h3>
                  <strong>{statistics.publishedQuestions}</strong>
                </div>

                <div className="admin-stat-card">
                  <h3>Pending Review</h3>
                  <strong>{statistics.pendingQuestions}</strong>
                </div>

                <div className="admin-stat-card">
                  <h3>Practice Attempts</h3>
                  <strong>{statistics.totalAttempts}</strong>
                </div>
              </div>
            )}
          </>
        );

      case "Manage Students":
        return <AdminStudents />;

      case "Question Management":
        return <AdminQuestions />;

      case "Learning Materials":
        return <AdminLearningMaterials />;

      case "Exam Management":
        return <AdminExamManagement />;

      case "AI Question Review":
        return <AdminAIQuestionReview />;
      case "Analytics":
        return <AdminAnalytics />;
      case "Settings":
        return <AdminSettings />;

      case "Analytics":
        return <h2>Platform Analytics</h2>;

      case "Settings":
        return <h2>Admin Settings</h2>;

      default:
        return <h2>Page Not Found</h2>;
    }
  };

  return (
    <div
      className={`admin-layout ${
        collapsed && !isMobile ? "sidebar-collapsed" : ""
      }`}
    >
      {/* Admin Sidebar */}
      <AdminSidebar
        activePage={activePage}
        setActivePage={handleNavigation}
        collapsed={!isMobile && collapsed}
        mobileOpen={mobileOpen}
      />

      {/* Mobile Sidebar Overlay */}
      {isMobile && mobileOpen && (
        <div
          className="admin-sidebar-overlay"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Main Dashboard */}
      <main className="admin-main">
        {/* Header */}
        <header className="admin-header">
          <div className="admin-header-left">
            <button
              className="admin-menu-toggle"
              onClick={() => {
                if (isMobile) {
                  setMobileOpen(!mobileOpen);
                } else {
                  setCollapsed(!collapsed);
                }
              }}
              aria-label="Toggle admin sidebar"
              title="Toggle sidebar"
            >
              ☰
            </button>

            <div>
              <h1>{activePage}</h1>
              <p>Welcome back, {user?.fullName}</p>
            </div>
          </div>

          {/* Header Actions */}
          <div className="admin-header-actions">
            <button className="admin-logout-button" onClick={logout}>
              Logout
            </button>
          </div>
        </header>

        {/* Dashboard Content */}
        <section className="admin-content">{renderPage()}</section>
      </main>
    </div>
  );
}

export default AdminDashboard;
