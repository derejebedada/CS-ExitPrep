
import { useEffect, useState } from 'react'
import { getStudyRecommendations } from '../services/api'
import './StudyPlan.css'

function StudyPlan() {
  const [recommendations, setRecommendations] = useState([])
  const [completedTopics, setCompletedTopics] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchRecommendations = async () => {
    try {
      setLoading(true)
      setError('')

      const data = await getStudyRecommendations()

      setRecommendations(data.recommendations || [])
    } catch (error) {
      setError(
        error.message || 'Unable to load study recommendations.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRecommendations()
  }, [])

  const toggleTopic = (topic) => {
    setCompletedTopics((previous) =>
      previous.includes(topic)
        ? previous.filter((item) => item !== topic)
        : [...previous, topic]
    )
  }

  const completedTasks = completedTopics.length
  const totalTasks = recommendations.length
  const remainingTasks = totalTasks - completedTasks

  const progressPercentage = totalTasks
    ? Math.round((completedTasks / totalTasks) * 100)
    : 0

  const highPriority = recommendations.filter(
    (item) => item.priority === 'high'
  ).length

  const mediumPriority = recommendations.filter(
    (item) => item.priority === 'medium'
  ).length

  const getPriorityIcon = (priority) => {
    if (priority === 'high') return '🔥'
    if (priority === 'medium') return '📘'
    return '🏆'
  }

  if (loading) {
    return (
      <section className="study-plan">
        <div className="study-motivation">
          Loading your personalized study recommendations...
        </div>
      </section>
    )
  }

  if (error) {
    return (
      <section className="study-plan">
        <div className="study-motivation">
          <div>
            <h3>Unable to load your study plan</h3>
            <p>{error}</p>
            <button onClick={fetchRecommendations}>
              Try Again
            </button>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="study-plan">

      {/* Page Heading */}
      <div className="study-heading">
        <div>
          <span className="study-eyebrow">
            YOUR PERSONAL LEARNING ROUTINE
          </span>
          <h1>My Study Plan</h1>
          <p>
            Focus on topics that need improvement using your
            actual practice performance.
          </p>
        </div>

        <div className="study-heading-badge">
          <span>✦</span>
          PERSONALIZED LEARNING
        </div>
      </div>

      {/* Welcome Banner */}
      <div className="study-hero">
        <div className="study-hero-content">
          <span className="study-hero-label">
            YOUR SUCCESS STARTS HERE
          </span>

          <h2>
            Small steps. Consistent progress. Big results.
          </h2>

          <p>
            Your study recommendations are based on your
            performance across practiced topics.
          </p>

          <div className="study-hero-stats">
            <div>
              <strong>
                {completedTasks}/{totalTasks}
              </strong>
              <span>Topics reviewed</span>
            </div>

            <div className="study-hero-divider" />

            <div>
              <strong>{remainingTasks}</strong>
              <span>Topics remaining</span>
            </div>
          </div>
        </div>

        <div className="study-hero-visual">
          <div className="study-calendar">
            <div className="calendar-top">
              MY STUDY PLAN
            </div>
            <div className="calendar-symbol">✓</div>
            <div className="calendar-lines">
              <span />
              <span />
              <span />
            </div>
            <div className="calendar-star">✦</div>
          </div>
        </div>
      </div>

      {/* Overview */}
      <div className="study-overview-grid">
        <article className="study-overview-card">
          <div className="study-overview-icon blue">📚</div>
          <span>TOTAL TOPICS</span>
          <h3>{totalTasks}</h3>
          <p>Topics you have practiced</p>
        </article>

        <article className="study-overview-card">
          <div className="study-overview-icon orange">🔥</div>
          <span>HIGH PRIORITY</span>
          <h3>{highPriority}</h3>
          <p>Topics needing more practice</p>
        </article>

        <article className="study-overview-card">
          <div className="study-overview-icon green">📘</div>
          <span>MEDIUM PRIORITY</span>
          <h3>{mediumPriority}</h3>
          <p>Topics needing review</p>
        </article>
      </div>

      {/* Daily Progress */}
      <div className="study-progress-panel">
        <div className="study-progress-heading">
          <div>
            <span className="study-section-eyebrow">
              LEARNING ACHIEVEMENT
            </span>
            <h2>Study Progress</h2>
            <p>Track the topics you have reviewed.</p>
          </div>

          <div className="study-progress-percentage">
            {progressPercentage}%
          </div>
        </div>

        <div className="study-progress-track">
          <div
            className="study-progress-fill"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>

        <div className="study-progress-footer">
          <span>{completedTasks} topics reviewed</span>
          <span>{remainingTasks} topics remaining</span>
        </div>
      </div>

      {/* Recommendations */}
      <div className="study-task-section">
        <div className="study-section-heading">
          <div>
            <span className="study-section-eyebrow">
              PERSONALIZED RECOMMENDATIONS
            </span>
            <h2>Topics to Focus On</h2>
            <p>
              Your weakest topics appear first.
            </p>
          </div>

          <span className="study-task-count">
            {completedTasks}/{totalTasks} REVIEWED
          </span>
        </div>

        {recommendations.length > 0 ? (
          <div className="study-task-list">
            {recommendations.map((item, index) => {
              const completed = completedTopics.includes(item.topic)

              return (
                <article
                  className={`study-task-card ${completed ? 'is-completed' : ''}`}
                  key={item.topic}
                >
                  <label className="study-task-checkbox">
                    <input
                      type="checkbox"
                      checked={completed}
                      onChange={() => toggleTopic(item.topic)}
                    />
                    <span className="study-custom-check" />
                  </label>

                  <div className="study-task-icon">
                    {getPriorityIcon(item.priority)}
                  </div>

                  <div className="study-task-details">
                    <span className="study-task-category">
                      {item.priority.toUpperCase()} PRIORITY
                    </span>

                    <h3>{item.topic || 'Unnamed Topic'}</h3>

                    <p>{item.recommendation}</p>
                  </div>

                  <div className="study-task-meta">
                    <span
                      className={`study-priority ${item.priority}`}
                    >
                      {item.priority} Priority
                    </span>

                    <span className="study-task-duration">
                      {item.accuracy}% accuracy
                    </span>
                  </div>

                  <div className="study-task-status">
                    {completed ? (
                      <span className="task-done">
                        REVIEWED
                      </span>
                    ) : (
                      <span className="task-pending">
                        PENDING
                      </span>
                    )}
                  </div>

                  <span className="study-task-number">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </article>
              )
            })}
          </div>
        ) : (
          <div className="activity-empty">
            <span>📚</span>
            <h3>No recommendations yet</h3>
            <p>
              Answer some practice questions first.
              Your personalized topic recommendations
              will appear here.
            </p>
          </div>
        )}
      </div>

      {/* Motivation */}
      <div className="study-motivation">
        <span>✦</span>
        <div>
          <h3>Consistency beats intensity.</h3>
          <p>
            Focus on understanding your weak topics.
            Every improvement matters.
          </p>
        </div>
      </div>

    </section>
  )
}

export default StudyPlan
