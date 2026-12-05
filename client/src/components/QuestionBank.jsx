import { useEffect, useMemo, useState } from "react";
import "./QuestionBank.css";
import LoadingScreen from "./LoadingScreen";

import {
  getCurriculum,
  getPublishedQuestions,
  submitQuestionAnswer,
} from "../services/api";

const getId = (value) => {
  if (!value) return "";
  if (typeof value === "object") return String(value._id || value.id || "");
  return String(value);
};

const getName = (value, fallback = "") => {
  if (!value) return fallback;
  if (typeof value === "string") return value;
  return value.name || value.title || value.subject || value.topic || fallback;
};

const getReferenceName = (question, field, fallback) => {
  return getName(question[field], fallback);
};

function QuestionBank() {
  const [questions, setQuestions] = useState([]);
  const [curriculum, setCurriculum] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [selectedTheme, setSelectedTheme] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);

  const [search, setSearch] = useState("");
  const [selectedDifficulty, setSelectedDifficulty] = useState("All Levels");

  const [selectedQuestion, setSelectedQuestion] = useState(null);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [answerResult, setAnswerResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

        const [questionData, curriculumData] = await Promise.all([
          getPublishedQuestions(),
          getCurriculum(),
        ]);

        if (!isMounted) return;

        setQuestions(
          Array.isArray(questionData.questions) ? questionData.questions : [],
        );

        setCurriculum(
          Array.isArray(curriculumData.curriculum)
            ? curriculumData.curriculum
            : [],
        );
      } catch (err) {
        if (!isMounted) return;
        setError(err.message || "Unable to load the question bank.");
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [reloadKey]);

  // Look up themes by their MongoDB IDs.
  const themeLookup = useMemo(() => {
    const lookup = new Map();

    curriculum.forEach((theme) => {
      const themeId = getId(theme);
      const themeName = getName(theme);

      if (themeId) lookup.set(`id:${themeId}`, theme);
      if (themeName) {
        lookup.set(`name:${themeName.toLowerCase()}`, theme);
      }
    });

    return lookup;
  }, [curriculum]);

  // Look up courses and their parent themes.
  const subjectLookup = useMemo(() => {
    const lookup = new Map();

    curriculum.forEach((theme) => {
      (theme.subjects || []).forEach((subject) => {
        const entry = { theme, subject };

        const subjectId = getId(subject);
        const subjectName = getName(subject);

        if (subjectId) lookup.set(`id:${subjectId}`, entry);

        if (subjectName) {
          lookup.set(`name:${subjectName.toLowerCase()}`, entry);
        }
      });
    });

    return lookup;
  }, [curriculum]);

  // Organize questions into Theme → Course → Topic.
  const hierarchy = useMemo(() => {
    const themes = new Map();

    questions.forEach((question) => {
      const subjectRefId = getId(question.subjectRef);

      const subjectEntry =
        (subjectRefId && subjectLookup.get(`id:${subjectRefId}`)) ||
        subjectLookup.get(
          `name:${String(question.subject || "").toLowerCase()}`,
        );

      // Resolve the real course name instead of displaying its ID.

      // Resolve the actual course name from the curriculum.
      const subjectName =
        getName(subjectEntry?.subject) ||
        (typeof question.subjectRef === "object"
          ? getName(question.subjectRef)
          : "") ||
        question.subject ||
        "Unassigned course";

      // Resolve the actual theme name from the curriculum.
      const themeRefId = getId(question.themeRef);

      const themeEntry =
        (themeRefId && themeLookup.get(`id:${themeRefId}`)) ||
        subjectEntry?.theme;

      const themeName =
        getName(themeEntry) ||
        (typeof question.themeRef === "object"
          ? getName(question.themeRef)
          : "") ||
        question.theme ||
        "Other questions";

      const themeId = getId(themeEntry) || themeRefId || `theme:${themeName}`;

      const subjectId =
        subjectRefId ||
        getId(subjectEntry?.subject) ||
        `subject:${subjectName}`;

      // Resolve the actual topic name.
      const topicRefId = getId(question.topicRef);

      const curriculumSubject = subjectEntry?.subject;

      const matchedTopic = (curriculumSubject?.topics || []).find(
        (topic) =>
          getId(topic) === topicRefId ||
          (question.topic &&
            getName(topic).toLowerCase() ===
              String(question.topic).toLowerCase()),
      );

      const topicName =
        getName(matchedTopic) ||
        (typeof question.topicRef === "object"
          ? getName(question.topicRef)
          : "") ||
        question.topic ||
        "General questions";

      const topicId = topicRefId || getId(matchedTopic) || `topic:${topicName}`;

      if (!themes.has(themeId)) {
        themes.set(themeId, {
          id: themeId,
          name: themeName,
          subjects: new Map(),
        });
      }

      const theme = themes.get(themeId);

      if (!theme.subjects.has(subjectId)) {
        theme.subjects.set(subjectId, {
          id: subjectId,
          name: subjectName,
          topics: new Map(),
        });
      }

      const subject = theme.subjects.get(subjectId);

      if (!subject.topics.has(topicId)) {
        subject.topics.set(topicId, {
          id: topicId,
          name: topicName,
          questions: [],
        });
      }

      subject.topics.get(topicId).questions.push(question);
    });

    return Array.from(themes.values()).map((theme) => ({
      ...theme,
      subjects: Array.from(theme.subjects.values()).map((subject) => ({
        ...subject,
        topics: Array.from(subject.topics.values()),
      })),
    }));
  }, [questions, subjectLookup, themeLookup]);

  const currentTheme = hierarchy.find((theme) => theme.id === selectedTheme);

  const currentSubject = currentTheme?.subjects.find(
    (subject) => subject.id === selectedSubject,
  );

  const currentTopic = currentSubject?.topics.find(
    (topic) => topic.id === selectedTopic,
  );

  const visibleQuestions = useMemo(() => {
    if (!currentTopic) return [];

    return currentTopic.questions.filter((question) => {
      const difficulty = (question.difficulty || "medium").toLowerCase();
      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        !searchText ||
        (question.questionText || "").toLowerCase().includes(searchText) ||
        (question.subject || "").toLowerCase().includes(searchText) ||
        (question.topic || "").toLowerCase().includes(searchText);

      const matchesDifficulty =
        selectedDifficulty === "All Levels" ||
        difficulty === selectedDifficulty.toLowerCase();

      return matchesSearch && matchesDifficulty;
    });
  }, [currentTopic, search, selectedDifficulty]);

  const totalTopics = hierarchy.reduce(
    (total, theme) =>
      total +
      theme.subjects.reduce(
        (subjectTotal, subject) => subjectTotal + subject.topics.length,
        0,
      ),
    0,
  );

  const totalSubjects = hierarchy.reduce(
    (total, theme) => total + theme.subjects.length,
    0,
  );

  // Calculate statistics based on the student's current location.
  const statsQuestions = selectedTopic
    ? currentTopic?.questions || []
    : selectedSubject
      ? currentSubject?.topics.flatMap((topic) => topic.questions) || []
      : selectedTheme
        ? currentTheme?.subjects.flatMap((subject) =>
            subject.topics.flatMap((topic) => topic.questions),
          ) || []
        : questions;

  const easyCount = statsQuestions.filter(
    (question) => question.difficulty?.toLowerCase() === "easy",
  ).length;

  const mediumCount = statsQuestions.filter(
    (question) => question.difficulty?.toLowerCase() === "medium",
  ).length;

  const hardCount = statsQuestions.filter(
    (question) => question.difficulty?.toLowerCase() === "hard",
  ).length;

  const resetNavigation = () => {
    setSelectedTheme(null);
    setSelectedSubject(null);
    setSelectedTopic(null);
    setSearch("");
    setSelectedDifficulty("All Levels");
  };

  const openTheme = (themeId) => {
    setSelectedTheme(themeId);
    setSelectedSubject(null);
    setSelectedTopic(null);
    setSearch("");
    setSelectedDifficulty("All Levels");
  };

  const openSubject = (subjectId) => {
    setSelectedSubject(subjectId);
    setSelectedTopic(null);
    setSearch("");
    setSelectedDifficulty("All Levels");
  };

  const openTopic = (topicId) => {
    setSelectedTopic(topicId);
    setSearch("");
    setSelectedDifficulty("All Levels");
  };

  const handleRetry = () => {
    setReloadKey((previous) => previous + 1);
  };

  const handleOpenQuestion = (question) => {
    setSelectedQuestion(question);
    setSelectedAnswer(null);
    setAnswerResult(null);
    setSubmitError("");
  };

  const handleCloseQuestion = () => {
    if (submitting) return;

    setSelectedQuestion(null);
    setSelectedAnswer(null);
    setAnswerResult(null);
    setSubmitError("");
  };

  const handleSubmitAnswer = async () => {
    if (!selectedQuestion || selectedAnswer === null) {
      setSubmitError("Please select an answer first.");
      return;
    }

    if (answerResult || submitting) return;

    try {
      setSubmitting(true);
      setSubmitError("");

      const data = await submitQuestionAnswer(
        selectedQuestion._id,
        selectedAnswer,
      );

      setAnswerResult(data);
    } catch (err) {
      setSubmitError(err.message || "Unable to submit your answer.");
    } finally {
      setSubmitting(false);
    }
  };

  const pageTitle = selectedTopic
    ? currentTopic?.name
    : selectedSubject
      ? currentSubject?.name
      : selectedTheme
        ? currentTheme?.name
        : "Explore the curriculum";

  return (
    <section className="question-bank">
      {/* HERO */}
      <div className="qb-hero">
        <div className="qb-hero-content">
          <span className="qb-eyebrow">
            <span className="qb-live-dot" />
            YOUR EXAM PRACTICE LIBRARY
          </span>

          <h1>
            Learn by topic.
            <br />
            <span>Practice with purpose.</span>
          </h1>

          <p>
            Explore your Computer Science curriculum step by step. Choose a
            theme, open a course, study a topic, and practice the questions
            prepared for it.
          </p>

          <div className="qb-hero-bottom">
            <div className="qb-hero-stat">
              <strong>{questions.length.toString().padStart(2, "0")}</strong>
              <span>AVAILABLE QUESTIONS</span>
            </div>

            <div className="qb-hero-divider" />

            <div className="qb-hero-stat">
              <strong>{totalSubjects.toString().padStart(2, "0")}</strong>
              <span>COURSES</span>
            </div>

            <div className="qb-hero-divider" />

            <div className="qb-hero-stat">
              <strong>{totalTopics.toString().padStart(2, "0")}</strong>
              <span>TOPICS</span>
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
          <span className="qb-section-label">YOUR LEARNING PATH</span>
          <h2>{pageTitle}</h2>
          <p>
            {selectedTopic
              ? "Practice the questions belonging to this topic."
              : selectedSubject
                ? "Choose a topic to see its practice questions."
                : selectedTheme
                  ? "Choose a course to continue learning."
                  : "Start with a theme and move through the curriculum."}
          </p>
        </div>

        <div className="qb-result-count">
          <strong>{statsQuestions.length}</strong>
          <span>TOTAL QUESTIONS</span>
        </div>
      </div>

      {/* STATISTICS */}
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

      {/* BREADCRUMB NAVIGATION */}
      <div className="qb-breadcrumb">
        <button type="button" onClick={resetNavigation}>
          All themes
        </button>

        {currentTheme && (
          <>
            <span>›</span>
            <button
              type="button"
              onClick={() => {
                setSelectedSubject(null);
                setSelectedTopic(null);
              }}
            >
              {currentTheme.name}
            </button>
          </>
        )}

        {currentSubject && (
          <>
            <span>›</span>
            <button type="button" onClick={() => setSelectedTopic(null)}>
              {currentSubject.name}
            </button>
          </>
        )}

        {currentTopic && (
          <>
            <span>›</span>
            <strong>{currentTopic.name}</strong>
          </>
        )}
      </div>

      {/* LOADING AND ERROR STATES */}
      {loading ? (
        <LoadingScreen
          title="Loading your question bank..."
          message="Organizing your curriculum and questions."
        />
      ) : error ? (
        <div className="qb-empty-state">
          <h3>Unable to load the question bank</h3>
          <p>{error}</p>
          <button type="button" onClick={handleRetry}>
            Try again
          </button>
        </div>
      ) : questions.length === 0 ? (
        <div className="qb-empty-state">
          <div className="qb-empty-icon">⌕</div>
          <h3>No published questions yet</h3>
          <p>Questions published by your administrator will appear here.</p>
        </div>
      ) : (
        <>
          {/* THEMES */}
          {!selectedTheme && (
            <div className="qb-hierarchy-section">
              <div className="qb-list-heading">
                <h3>Choose a theme</h3>
                <span>{hierarchy.length} themes</span>
              </div>

              <div className="qb-hierarchy-grid">
                {hierarchy.map((theme, index) => {
                  const subjectCount = theme.subjects.length;
                  const questionCount = theme.subjects.reduce(
                    (total, subject) =>
                      total +
                      subject.topics.reduce(
                        (topicTotal, topic) =>
                          topicTotal + topic.questions.length,
                        0,
                      ),
                    0,
                  );

                  return (
                    <button
                      type="button"
                      className="qb-hierarchy-card qb-theme-card"
                      key={theme.id}
                      onClick={() => openTheme(theme.id)}
                    >
                      <span className="qb-hierarchy-number">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="qb-hierarchy-icon">▦</span>
                      <span className="qb-hierarchy-card-title">
                        {theme.name}
                      </span>
                      <span className="qb-hierarchy-card-meta">
                        {subjectCount} courses · {questionCount} questions
                      </span>
                      <span className="qb-hierarchy-arrow">→</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* COURSES */}
          {selectedTheme && !selectedSubject && currentTheme && (
            <div className="qb-hierarchy-section">
              <div className="qb-list-heading">
                <h3>Courses in {currentTheme.name}</h3>
                <span>{currentTheme.subjects.length} courses</span>
              </div>

              <div className="qb-hierarchy-grid">
                {currentTheme.subjects.map((subject, index) => {
                  const questionCount = subject.topics.reduce(
                    (total, topic) => total + topic.questions.length,
                    0,
                  );

                  return (
                    <button
                      type="button"
                      className="qb-hierarchy-card"
                      key={subject.id}
                      onClick={() => openSubject(subject.id)}
                    >
                      <span className="qb-hierarchy-number">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="qb-hierarchy-icon">▤</span>
                      <span className="qb-hierarchy-card-title">
                        {subject.name}
                      </span>
                      <span className="qb-hierarchy-card-meta">
                        {subject.topics.length} topics · {questionCount}{" "}
                        questions
                      </span>
                      <span className="qb-hierarchy-arrow">→</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TOPICS */}
          {selectedSubject && !selectedTopic && currentSubject && (
            <div className="qb-hierarchy-section">
              <div className="qb-list-heading">
                <h3>Topics in {currentSubject.name}</h3>
                <span>{currentSubject.topics.length} topics</span>
              </div>

              <div className="qb-topic-list">
                {currentSubject.topics.map((topic, index) => (
                  <button
                    type="button"
                    className="qb-topic-card"
                    key={topic.id}
                    onClick={() => openTopic(topic.id)}
                  >
                    <span className="qb-topic-number">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <span className="qb-topic-info">
                      <strong>{topic.name}</strong>
                      <small>{topic.questions.length} practice questions</small>
                    </span>

                    <span className="qb-topic-action">View questions →</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* QUESTIONS */}
          {selectedTopic && currentTopic && (
            <div className="qb-hierarchy-section">
              <div className="qb-filter-panel">
                <div className="qb-filter-heading">
                  <div>
                    <h3>Practice this topic</h3>
                    <p>Search questions or filter them by difficulty.</p>
                  </div>

                  <button
                    type="button"
                    className="qb-clear-button"
                    onClick={() => {
                      setSearch("");
                      setSelectedDifficulty("All Levels");
                    }}
                  >
                    Reset filters
                  </button>
                </div>

                <div className="qb-filter-controls">
                  <div className="qb-search-box">
                    <input
                      type="search"
                      placeholder="Search questions..."
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      aria-label="Search questions"
                    />
                  </div>

                  <select
                    value={selectedDifficulty}
                    onChange={(event) =>
                      setSelectedDifficulty(event.target.value)
                    }
                    aria-label="Filter by difficulty"
                  >
                    <option value="All Levels">All difficulty levels</option>
                    <option value="Easy">Easy</option>
                    <option value="Medium">Medium</option>
                    <option value="Hard">Hard</option>
                  </select>
                </div>
              </div>

              <div className="qb-list-heading">
                <h3>Questions</h3>
                <span>{visibleQuestions.length} questions found</span>
              </div>

              <div className="qb-questions-list">
                {visibleQuestions.length > 0 ? (
                  visibleQuestions.map((question, index) => {
                    const difficulty = (
                      question.difficulty || "medium"
                    ).toLowerCase();

                    return (
                      <button
                        type="button"
                        className="qb-question-card qb-question-card-button"
                        key={question._id}
                        onClick={() => handleOpenQuestion(question)}
                      >
                        <span className="qb-question-number">
                          {String(index + 1).padStart(2, "0")}
                        </span>

                        <span className="qb-question-content">
                          <span className="qb-question-meta">
                            <span className="qb-subject-tag">
                              {currentSubject.name}
                            </span>

                            <span className={`qb-difficulty qb-${difficulty}`}>
                              {difficulty.charAt(0).toUpperCase() +
                                difficulty.slice(1)}
                            </span>
                          </span>

                          <strong>{question.questionText}</strong>
                          <small className="qb-question-type">
                            {currentTopic.name}
                          </small>
                        </span>

                        <span className="qb-question-action">↗</span>
                      </button>
                    );
                  })
                ) : (
                  <div className="qb-empty-state">
                    <div className="qb-empty-icon">⌕</div>
                    <h3>No questions found</h3>
                    <p>
                      There are no questions matching these filters in this
                      topic.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearch("");
                        setSelectedDifficulty("All Levels");
                      }}
                    >
                      Clear filters
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* PRACTICE MODAL */}
      {selectedQuestion && (
        <div className="qb-practice-overlay" onClick={handleCloseQuestion}>
          <div
            className="qb-practice-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="qb-practice-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="qb-practice-header">
              <div>
                <span className="qb-section-label">QUESTION PRACTICE</span>
                <h2 id="qb-practice-title">Test your understanding</h2>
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
                {currentSubject?.name ||
                  getName(
                    selectedQuestion.subjectRef,
                    selectedQuestion.subject || "Course",
                  )}
              </span>

              <span
                className={`qb-difficulty qb-${(
                  selectedQuestion.difficulty || "medium"
                ).toLowerCase()}`}
              >
                {selectedQuestion.difficulty || "Medium"}
              </span>
            </div>

            <h3 className="qb-practice-question">
              {selectedQuestion.questionText}
            </h3>

            <div className="qb-practice-options">
              {(selectedQuestion.options || []).map((option, index) => {
                const isSelected = selectedAnswer === index;
                const isCorrect =
                  answerResult && answerResult.correctAnswer === index;
                const isIncorrect =
                  answerResult && isSelected && !answerResult.isCorrect;

                return (
                  <button
                    type="button"
                    key={index}
                    className={[
                      "qb-practice-option",
                      isSelected ? "selected" : "",
                      isCorrect ? "correct" : "",
                      isIncorrect ? "incorrect" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onClick={() => {
                      if (!answerResult && !submitting) {
                        setSelectedAnswer(index);
                        setSubmitError("");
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
                );
              })}
            </div>

            {submitError && <p className="qb-submit-error">{submitError}</p>}

            {answerResult && (
              <div
                className={`qb-answer-feedback ${
                  answerResult.isCorrect ? "correct" : "incorrect"
                }`}
                role="status"
              >
                <h3>
                  {answerResult.isCorrect
                    ? "Correct answer!"
                    : "Not quite. Keep learning!"}
                </h3>
                <p>
                  {answerResult.explanation ||
                    "Review the correct answer and continue practicing."}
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
                  {submitting ? "Submitting..." : "Submit Answer"}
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
            Every topic brings you one step closer to exam readiness.
          </strong>
          <p>
            Learn the concept, practice the questions, and build your
            confidence.
          </p>
        </div>
      </div>
    </section>
  );
}

export default QuestionBank;
