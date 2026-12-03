
import { useEffect, useMemo, useState } from 'react'
import './QuestionBank.css'

import {
  getPublishedQuestions,
  submitQuestionAnswer
} from '../services/api'

function QuestionBank() {
  // ==========================================
  // 1. STATE MANAGEMENT
  // ==========================================

  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [selectedSubject, setSelectedSubject] = useState('All Subjects')
  const [selectedDifficulty, setSelectedDifficulty] = useState('All Levels')

  const [reloadKey, setReloadKey] = useState(0)

  // Practice modal state
  const [selectedQuestion, setSelectedQuestion] = useState(null)
  const [selectedAnswer, setSelectedAnswer] = useState(null)
  const [answerResult, setAnswerResult] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  // ==========================================
  // 2. FETCH PUBLISHED QUESTIONS
  // ==========================================

  useEffect(() => {
    let isMounted = true

    const loadQuestions = async () => {
      try {
        setLoading(true)
        setError('')

        const data = await getPublishedQuestions()

        if (!isMounted) return

        setQuestions(
          Array.isArray(data.questions) ? data.questions : []
        )
      } catch (error) {
        if (!isMounted) return

        setError(error.message || 'Unable to load questions.')
        setQuestions([])
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    loadQuestions()

    return () => {
      isMounted = false
    }
  }, [reloadKey])

  // ==========================================
  // 3. GET AVAILABLE SUBJECTS
  // ==========================================

  const subjects = useMemo(() => {
    return [
      ...new Set(
        questions.map((question) => question.subject).filter(Boolean)
      )
    ]
  }, [questions])

  // ==========================================
  // 4. SEARCH AND FILTER QUESTIONS
  // ==========================================

  const filteredQuestions = useMemo(() => {
    return questions.filter((question) => {
      const searchText = search.toLowerCase()

      const questionText = question.questionText || ''
      const subject = question.subject || ''
      const topic = question.topic || ''

      const difficulty = (question.difficulty || 'medium').toLowerCase()

      const matchesSearch =
        questionText.toLowerCase().includes(searchText) ||
        subject.toLowerCase().includes(searchText) ||
        topic.toLowerCase().includes(searchText)

      const matchesSubject =
        selectedSubject === 'All Subjects' ||
        subject === selectedSubject

      const matchesDifficulty =
        selectedDifficulty === 'All Levels' ||
        difficulty === selectedDifficulty.toLowerCase()

      return (
        matchesSearch &&
        matchesSubject &&
        matchesDifficulty
      )
    })
  }, [questions, search, selectedSubject, selectedDifficulty])

  // ==========================================
  // 5. QUESTION STATISTICS
  // ==========================================

  const easyCount = questions.filter(
    (question) => question.difficulty === 'easy'
  ).length

  const mediumCount = questions.filter(
    (question) => question.difficulty === 'medium'
  ).length

  const hardCount = questions.filter(
    (question) => question.difficulty === 'hard'
  ).length

  // ==========================================
  // 6. CLEAR FILTERS
  // ==========================================

  const clearFilters = () => {
    setSearch('')
    setSelectedSubject('All Subjects')
    setSelectedDifficulty('All Levels')
  }

  // ==========================================
  // 7. RETRY LOADING QUESTIONS
  // ==========================================

  const handleRetry = () => {
    setReloadKey((previous) => previous + 1)
  }

  // ==========================================
  // 8. OPEN PRACTICE QUESTION
  // ==========================================

  const handleOpenQuestion = (question) => {
    setSelectedQuestion(question)
    setSelectedAnswer(null)
    setAnswerResult(null)
    setSubmitError('')
  }

  // ==========================================
  // 9. CLOSE PRACTICE MODAL
  // ==========================================

  const handleCloseQuestion = () => {
    if (submitting) return

    setSelectedQuestion(null)
    setSelectedAnswer(null)
    setAnswerResult(null)
    setSubmitError('')
  }

  // ==========================================
  // 10. SUBMIT STUDENT ANSWER
  // ==========================================

  const handleSubmitAnswer = async () => {
    if (!selectedQuestion || selectedAnswer === null) {
      setSubmitError('Please select an answer first.')
      return
    }

    if (answerResult || submitting) {
      return
    }

    try {
      setSubmitting(true)
      setSubmitError('')

      const data = await submitQuestionAnswer(
        selectedQuestion._id,
        selectedAnswer
      )

      setAnswerResult(data)
    } catch (error) {
      setSubmitError(
        error.message || 'Unable to submit your answer.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  // ==========================================
  // 11. RENDER USER INTERFACE
  // ==========================================

  return (
    <section className="question-bank">

      {/* HERO SECTION */}
      <div className="qb-hero">
        <div className="qb-hero-content">
          <span className="qb-eyebrow">
            <span className="qb-live-dot" />
            YOUR EXAM PRACTICE LIBRARY
          </span>

          <h1>
            Practice smarter.
            <br />
            <span>Become exam ready.</span>
          </h1>

          <p>
            Explore Computer Science questions, challenge your understanding,
            and strengthen your knowledge one question at a time.
          </p>

          <div className="qb-hero-bottom">
            <div className="qb-hero-stat">
              <strong>
                {questions.length.toString().padStart(2, '0')}
              </strong>
              <span>AVAILABLE QUESTIONS</span>
            </div>

            <div className="qb-hero-divider" />

            <div className="qb-hero-stat">
              <strong>
                {subjects.length.toString().padStart(2, '0')}
              </strong>
              <span>SUBJECT AREAS</span>
            </div>
          </div>
        </div>

        <div className="qb-hero-visual">
          <div className="qb-orbit qb-orbit-one" />
          <div className="qb-orbit qb-orbit-two" />

          <div className="qb-hero-document">
            <div className="qb-document-top">
              <span>CS</span>
              <span>EXITPREP</span>
            </div>

            <div className="qb-document-line long" />
            <div className="qb-document-line" />
            <div className="qb-document-line short" />

            <div className="qb-document-question">Q?</div>
          </div>

          <div className="qb-floating-icon qb-float-one">✓</div>
          <div className="qb-floating-icon qb-float-two">01</div>
        </div>
      </div>

      {/* PAGE HEADING */}
      <div className="qb-section-heading">
        <div>
          <span className="qb-section-label">QUESTION COLLECTION</span>
          <h2>Explore questions</h2>
          <p>Find questions that match your learning goals.</p>
        </div>

        <div className="qb-result-count">
          <strong>{filteredQuestions.length}</strong>
          <span>RESULTS</span>
        </div>
      </div>

      {/* QUESTION STATISTICS */}
      <div className="qb-stats-grid">
        <div className="qb-stat-card">
          <div className="qb-stat-icon qb-stat-blue">▤</div>
          <div>
            <span>TOTAL QUESTIONS</span>
            <strong>{questions.length}</strong>
          </div>
        </div>

        <div className="qb-stat-card">
          <div className="qb-stat-icon qb-stat-green">✓</div>
          <div>
            <span>EASY QUESTIONS</span>
            <strong>{easyCount}</strong>
          </div>
        </div>

        <div className="qb-stat-card">
          <div className="qb-stat-icon qb-stat-orange">◆</div>
          <div>
            <span>MEDIUM QUESTIONS</span>
            <strong>{mediumCount}</strong>
          </div>
        </div>

        <div className="qb-stat-card">
          <div className="qb-stat-icon qb-stat-red">⚡</div>
          <div>
            <span>HARD QUESTIONS</span>
            <strong>{hardCount}</strong>
          </div>
        </div>
      </div>

      {/* SEARCH AND FILTERS */}
      <div className="qb-filter-panel">
        <div className="qb-filter-heading">
          <div>
            <h3>Find your next challenge</h3>
            <p>Search and filter the question collection.</p>
          </div>

          <button
            type="button"
            className="qb-clear-button"
            onClick={clearFilters}
          >
            Reset filters
          </button>
        </div>

        <div className="qb-filter-controls">
          <div className="qb-search-box">
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>

            <input
              type="search"
              placeholder="Search questions, subjects, or topics..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search questions"
            />
          </div>

          <select
            value={selectedSubject}
            onChange={(event) => setSelectedSubject(event.target.value)}
            aria-label="Filter by subject"
          >
            <option value="All Subjects">All Subjects</option>

            {subjects.map((subject) => (
              <option key={subject} value={subject}>
                {subject}
              </option>
            ))}
          </select>

          <select
            value={selectedDifficulty}
            onChange={(event) => setSelectedDifficulty(event.target.value)}
            aria-label="Filter by difficulty"
          >
            <option value="All Levels">All Levels</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>
      </div>

      {/* QUESTIONS LIST */}
      <div className="qb-list-heading">
        <h3>Available questions</h3>
        <span>{filteredQuestions.length} questions found</span>
      </div>

      <div className="qb-questions-list">

        {loading ? (
          <div className="qb-empty-state">
            <h3>Loading questions...</h3>
            <p>Please wait while we retrieve questions.</p>
          </div>

        ) : error ? (
          <div className="qb-empty-state">
            <h3>Unable to load questions</h3>
            <p>{error}</p>

            <button type="button" onClick={handleRetry}>
              Try again
            </button>
          </div>

        ) : filteredQuestions.length > 0 ? (

          filteredQuestions.map((question, index) => {
            const difficulty = (
              question.difficulty || 'medium'
            ).toLowerCase()

            return (
              <article
                className="qb-question-card"
                key={question._id}
                onClick={() => handleOpenQuestion(question)}
                role="button"
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    handleOpenQuestion(question)
                  }
                }}
              >
                <div className="qb-question-number">
                  {(index + 1).toString().padStart(2, '0')}
                </div>

                <div className="qb-question-content">
                  <div className="qb-question-meta">
                    <span className="qb-subject-tag">
                      {question.subject}
                    </span>

                    <span
                      className={`qb-difficulty qb-${difficulty}`}
                    >
                      {difficulty.charAt(0).toUpperCase() +
                        difficulty.slice(1)}
                    </span>
                  </div>

                  <h3>{question.questionText}</h3>

                  <span className="qb-question-type">
                    {question.topic || 'General'}
                  </span>
                </div>

                <div className="qb-question-action">
                  ↗
                </div>
              </article>
            )
          })

        ) : (
          <div className="qb-empty-state">
            <div className="qb-empty-icon">⌕</div>

            <h3>
              {questions.length === 0
                ? 'No published questions yet'
                : 'No matching questions'}
            </h3>

            <p>
              {questions.length === 0
                ? 'Questions published by your administrator will appear here.'
                : "We couldn't find questions matching your current filters."}
            </p>

            {questions.length > 0 && (
              <button type="button" onClick={clearFilters}>
                Clear all filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* PRACTICE QUESTION MODAL */}
      {selectedQuestion && (
        <div
          className="qb-practice-overlay"
          onClick={handleCloseQuestion}
        >
          <div
            className="qb-practice-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="qb-practice-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="qb-practice-header">
              <div>
                <span className="qb-section-label">
                  QUESTION PRACTICE
                </span>
                <h2 id="qb-practice-title">
                  Test your understanding
                </h2>
              </div>

              <button
                type="button"
                onClick={handleCloseQuestion}
                disabled={submitting}
                aria-label="Close question"
              >
                ×
              </button>
            </div>

            <div className="qb-practice-meta">
              <span className="qb-subject-tag">
                {selectedQuestion.subject}
              </span>

              <span
                className={`qb-difficulty qb-${(
                  selectedQuestion.difficulty || 'medium'
                ).toLowerCase()}`}
              >
                {selectedQuestion.difficulty || 'Medium'}
              </span>
            </div>

            <h3 className="qb-practice-question">
              {selectedQuestion.questionText}
            </h3>

            <div className="qb-practice-options">
              {selectedQuestion.options.map((option, index) => {
                const isSelected = selectedAnswer === index

                const isCorrect =
                  answerResult &&
                  answerResult.correctAnswer === index

                const isIncorrect =
                  answerResult &&
                  isSelected &&
                  !answerResult.isCorrect

                return (
                  <button
                    type="button"
                    key={index}
                    className={[
                      'qb-practice-option',
                      isSelected ? 'selected' : '',
                      isCorrect ? 'correct' : '',
                      isIncorrect ? 'incorrect' : ''
                    ].filter(Boolean).join(' ')}
                    onClick={() => {
                      if (!answerResult && !submitting) {
                        setSelectedAnswer(index)
                        setSubmitError('')
                      }
                    }}
                    disabled={Boolean(answerResult) || submitting}
                  >
                    <span className="qb-option-letter">
                      {String.fromCharCode(65 + index)}
                    </span>

                    <span>{option}</span>

                    {isCorrect && <span>✓</span>}
                    {isIncorrect && <span>✕</span>}
                  </button>
                )
              })}
            </div>

            {submitError && (
              <p className="qb-submit-error">
                {submitError}
              </p>
            )}

            {answerResult && (
              <div
                className={`qb-answer-feedback ${
                  answerResult.isCorrect ? 'correct' : 'incorrect'
                }`}
                role="status"
              >
                <h3>
                  {answerResult.isCorrect
                    ? 'Correct answer!'
                    : 'Not quite. Keep learning!'}
                </h3>

                <p>
                  {answerResult.explanation ||
                    'Review the correct answer and continue practicing.'}
                </p>
              </div>
            )}

            <div className="qb-practice-footer">
              <button
                type="button"
                className="qb-practice-cancel"
                onClick={handleCloseQuestion}
                disabled={submitting}
              >
                Close
              </button>

              {!answerResult && (
                <button
                  type="button"
                  className="qb-practice-submit"
                  onClick={handleSubmitAnswer}
                  disabled={selectedAnswer === null || submitting}
                >
                  {submitting ? 'Submitting...' : 'Submit Answer'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FOOTER */}
      <div className="qb-footer">
        <span>✦</span>
        <div>
          <strong>
            Every question is a step toward better understanding.
          </strong>
          <p>
            Keep practicing, review your mistakes, and build confidence.
          </p>
        </div>
      </div>

    </section>
  )
}

export default QuestionBank