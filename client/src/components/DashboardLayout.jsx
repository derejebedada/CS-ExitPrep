
import { useState } from 'react'
import Sidebar from './Sidebar'
import './DashboardLayout.css'

import Overview from './Overview'
import Subjects from './Subjects'
import QuestionBank from './QuestionBank'
import Practice from './Practice'
import MockExams from './MockExams'
import AITutor from './AITutor'
import Progress from './Progress'
import StudyPlan from './StudyPlan'
import Settings from './Settings'
import { useAuth } from '../context/AuthContext'

function DashboardLayout() {
  const [activePage, setActivePage] = useState('Overview')
  const [collapsed, setCollapsed] = useState(false)
  const { user, logout } = useAuth()

  const renderPage = () => {
    switch (activePage) {
      case 'Overview':
        return <Overview />
      case 'My Subjects':
        return <Subjects />
      case 'Question Bank':
        return <QuestionBank />
      case 'Practice':
        return <Practice />
      case 'Mock Exams':
        return <MockExams />
      case 'AI Tutor':
        return <AITutor />
      case 'My Progress':
        return <Progress />
      case 'Study Plan':
        return <StudyPlan />
      case 'Settings':
        return <Settings />
      default:
        return <h1>Page not found</h1>
    }
  }

  return (
    <div className="dashboard-layout">

      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
        collapsed={collapsed}
        user={user}
        logout={logout}
      />

      <main className={`dashboard-main ${collapsed ? 'expanded' : ''}`}>

        <header className="dashboard-header">

        <button
        className="collapse-btn"
        onClick={() => setCollapsed(!collapsed)}
        title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        >
          <rect x="3" y="4" width="18" height="16" rx="3" />
          <path d="M9 4v16" />
          <path d="M14 9h3" />
          <path d="M14 13h3" />
        </svg>
      </button>

          <h2>{activePage}</h2>

        </header>

        <section className="dashboard-content">
          {renderPage()}
        </section>

      </main>
    </div>
  )
}

export default DashboardLayout
