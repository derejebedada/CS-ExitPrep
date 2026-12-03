
import './AdminSidebar.css'
import logo from '../assets/CSexitprep.png'

const menuItems = [
  { name: 'Overview', icon: '📊' },
  { name: 'Manage Students', icon: '👨‍🎓' },
  { name: 'Question Management', icon: '📝' },
  { name: 'Learning Materials', icon: '📖' },
  { name: 'Exam Management', icon: '📚' },
  { name: 'AI Question Review', icon: '🤖' },
  { name: 'Analytics', icon: '📈' },
  { name: 'Settings', icon: '⚙️' }
]

function AdminSidebar({
  activePage,
  setActivePage,
  collapsed,
  mobileOpen
}) {
  return (
    <aside
      className={`admin-sidebar
        ${collapsed ? 'collapsed' : ''}
        ${mobileOpen ? 'mobile-open' : ''}
      `}
    >
      {/* Sidebar Branding */}
      <div className="admin-sidebar-brand">
        <div className="admin-brand-icon">
          <img
            src={logo}
            alt="CS ExitPrep Logo"
            className="admin-logo"
          />
        </div>

        <div className="admin-brand-text">
          <h2>CS ExitPrep</h2>
          <span>ADMIN PANEL</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="admin-sidebar-nav">
        <p className="admin-sidebar-label">
          MANAGEMENT
        </p>

        {menuItems.map((item) => (
          <button
            key={item.name}
            title={collapsed ? item.name : ''}
            className={`admin-menu-link ${
              activePage === item.name ? 'active' : ''
            }`}
            onClick={() => setActivePage(item.name)}
          >
            <span className="admin-menu-icon">
              {item.icon}
            </span>

            <span className="admin-menu-text">
              {item.name}
            </span>
          </button>
        ))}
      </nav>

      {/* Sidebar Footer */}
      <div className="admin-sidebar-footer">
        <span>CS ExitPrep</span>
        <small>Administrator Workspace</small>
      </div>
    </aside>
  )
}

export default AdminSidebar
