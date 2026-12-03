import { useState } from "react";
import "./Sidebar.css";

const menuGroups = [
  {
    title: "LEARNING",
    items: [
      { name: "Overview", icon: "home" },
      { name: "My Subjects", icon: "book" },
      { name: "Question Bank", icon: "layers" },
      { name: "Practice", icon: "pencil" },
      { name: "Mock Exams", icon: "clipboard" },
    ],
  },
  {
    title: "PERSONAL",
    items: [
      { name: "AI Tutor", icon: "sparkles" },
      { name: "My Progress", icon: "chart" },
      { name: "Study Plan", icon: "calendar" },
    ],
  },
];

function MenuIcon({ name }) {
  const paths = {
    home: (
      <>
        <path d="m3 10 9-7 9 7" />
        <path d="M5 9v12h14V9" />
        <path d="M9 21v-7h6v7" />
      </>
    ),
    book: (
      <>
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
      </>
    ),
    layers: (
      <>
        <path d="m12 3 9 5-9 5-9-5 9-5Z" />
        <path d="m3 12 9 5 9-5" />
        <path d="m3 16 9 5 9-5" />
      </>
    ),
    pencil: (
      <>
        <path d="m16 4 4 4" />
        <path d="M4 20l4-.8L19 8a2.8 2.8 0 0 0-4-4L4 15l0 5Z" />
      </>
    ),
    clipboard: (
      <>
        <rect x="5" y="4" width="14" height="17" rx="2" />
        <path d="M9 4V2h6v2M9 12l2 2 4-4" />
      </>
    ),
    sparkles: (
      <>
        <path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" />
        <path d="m19 14 1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2Z" />
      </>
    ),
    chart: (
      <>
        <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.8 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.8-1l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.8-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.8 1l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1 0 2Z" />
      </>
    ),
  };

  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

function Sidebar({ activePage, setActivePage, collapsed, user, logout }) {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  return (
    <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
      <div className="sidebar-brand">
        <img
          src="/CSexitprep.png"
          alt="CS ExitPrep Logo"
          className="brand-logo"
        />

        {!collapsed && (
          <div className="brand-text">
            <h2>CS ExitPrep</h2>
            <span>EXAM PREPARATION</span>
          </div>
        )}
      </div>

      <nav className="sidebar-navigation">
        {menuGroups.map((group) => (
          <div className="sidebar-group" key={group.title}>
            {!collapsed && <p className="sidebar-label">{group.title}</p>}

            {group.items.map((item) => (
              <button
                key={item.name}
                title={collapsed ? item.name : ""}
                className={`sidebar-link ${
                  activePage === item.name ? "active" : ""
                }`}
                onClick={() => setActivePage(item.name)}
              >
                <span className="menu-icon">
                  <MenuIcon name={item.icon} />
                </span>

                {!collapsed && <span className="menu-text">{item.name}</span>}
              </button>
            ))}
          </div>
        ))}

        <div className="sidebar-group">
          {!collapsed && <p className="sidebar-label">ACCOUNT</p>}

          <button
            title={collapsed ? "Settings" : ""}
            className={`sidebar-link ${
              activePage === "Settings" ? "active" : ""
            }`}
            onClick={() => setActivePage("Settings")}
          >
            <span className="menu-icon">
              <MenuIcon name="settings" />
            </span>
            {!collapsed && <span className="menu-text">Settings</span>}
          </button>
        </div>
      </nav>

      <div className="sidebar-profile">
        <button
          className="profile-trigger"
          onClick={() => setProfileMenuOpen(!profileMenuOpen)}
          aria-expanded={profileMenuOpen}
          title="Account menu"
        >
          <div className="profile-avatar">
            {user?.fullName?.charAt(0).toUpperCase() || "S"}
          </div>

          {!collapsed && (
            <div className="profile-info">
              <strong>{user?.fullName || "Student"}</strong>
              <span>{user?.email || "Exit Exam Candidate"}</span>
            </div>
          )}

          <span className="profile-chevron">{profileMenuOpen ? "▲" : "▼"}</span>
        </button>

        {profileMenuOpen && (
          <div className="profile-dropdown">
            <div className="dropdown-heading">
              <strong>{user?.fullName || "Student"}</strong>
              <span>{user?.email || ""}</span>
            </div>

            <button
              onClick={() => {
                setActivePage("Settings");
                setProfileMenuOpen(false);
              }}
            >
              <span>👤</span>
              My Profile
            </button>

            <button
              onClick={() => {
                setActivePage("Settings");
                setProfileMenuOpen(false);
              }}
            >
              <span>⚙️</span>
              Account Settings
            </button>

            <div className="dropdown-divider"></div>

            <button
              className="dropdown-logout"
              onClick={async () => {
                try {
                  await logout();
                  setProfileMenuOpen(false);
                } catch (error) {
                  console.error("Logout failed:", error.message);
                }
              }}
            >
              <span>↪</span>
              Logout
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}

export default Sidebar;
