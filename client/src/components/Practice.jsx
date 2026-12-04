
import { useEffect, useMemo, useState } from "react";
import {
  getCurriculum,
  getPublishedQuestions,
  submitQuestionAnswer,
} from "../services/api";
import "./Practice.css";

// ==================================================
// HELPER FUNCTIONS
// ==================================================

const getId = (value) => {
  if (!value) return "";

  if (typeof value === "object") {
    return String(value._id || value.id || "");
  }

  return String(value);
};

const getName = (value, fallback = "") => {
  if (!value) return fallback;

  if (typeof value === "string") {
    if (/^[a-f\d]{24}$/i.test(value)) {
      return fallback;
    }

    return value;
  }

  if (typeof value === "object") {
    return (
      value.name ||
      value.title ||
      value.subject ||
      value.topic ||
      value.label ||
      fallback
    );
  }

  return fallback;
};

// Supports IDs, names, and fallback prefixes.
const getKey = (id, name, prefix = "item") => {
  const resolvedId = getId(id);

  if (resolvedId) {
    return `${prefix}-${resolvedId}`;
  }

  const resolvedName = String(name || "unknown")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return `${prefix}-${resolvedName || "unknown"}`;
};

const normalizeName = (value) => {
  return String(value || "").trim().toLowerCase();
};

const getDifficulty = (question) => {
  const value = String(question?.difficulty || "medium").toLowerCase();

  if (value.includes("easy")) return "easy";
  if (value.includes("hard")) return "hard";

  return "medium";
};

// Convert different backend option formats into readable text.
const getOptionText = (option) => {
  if (option === null || option === undefined) return "";

  if (typeof option === "string" || typeof option === "number") {
    return String(option);
  }

  if (typeof option === "object") {
    return String(
      option.text ||
        option.label ||
        option.value ||
        option.option ||
        option.answer ||
        ""
    );
  }

  return "";
};

// Support both array options and objects containing A, B, C, D.
const getOptions = (question) => {
  const options = question?.options;

  if (Array.isArray(options)) {
    return options;
  }

  if (options && typeof options === "object") {
    return ["A", "B", "C", "D"]
      .filter((key) => options[key] !== undefined)
      .map((key) => options[key]);
  }

  return [];
};

// Convert numeric answers or letters A-D into an option index.
const getCorrectIndex = (answer) => {
  if (answer === null || answer === undefined || answer === "") {
    return -1;
  }

  if (typeof answer === "object") {
    answer =
      answer.index ??
      answer.value ??
      answer.answer ??
      answer.correctAnswer;
  }

  if (typeof answer === "number") {
    return Number.isInteger(answer) && answer >= 0 && answer <= 3
      ? answer
      : -1;
  }

  const normalized = String(answer).trim().toUpperCase();

  if (/^[A-D]$/.test(normalized)) {
    return normalized.charCodeAt(0) - 65;
  }

  if (/^[0-3]$/.test(normalized)) {
    return Number(normalized);
  }

  return -1;
};

// ==================================================
// PRACTICE COMPONENT
// ==================================================

function Practice() {
  // Backend data
  const [questions, setQuestions] = useState([]);
  const [curriculum, setCurriculum] = useState([]);

  // Loading and error states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Curriculum navigation
  const [selectedTheme, setSelectedTheme] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [selectedTopic, setSelectedTopic] = useState("");

  // Practice settings
  const [difficulty, setDifficulty] = useState("all");

  // Practice session
  const [sessionQuestions, setSessionQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [answerResult, setAnswerResult] = useState(null);
  const [completedResults, setCompletedResults] = useState([]);

  const [sessionStarted, setSessionStarted] = useState(false);
  const [sessionFinished, setSessionFinished] = useState(false);

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // ==================================================
  // LOAD CURRICULUM AND QUESTIONS
  // ==================================================

  useEffect(() => {
    let mounted = true;

    const loadPracticeData = async () => {
      try {
        setLoading(true);
        setError("");

        const [questionData, curriculumData] = await Promise.all([
          getPublishedQuestions(),
          getCurriculum(),
        ]);

        if (!mounted) return;

        const loadedQuestions = Array.isArray(questionData?.questions)
          ? questionData.questions
          : Array.isArray(questionData)
            ? questionData
            : [];

        const loadedCurriculum = Array.isArray(
          curriculumData?.curriculum
        )
          ? curriculumData.curriculum
          : Array.isArray(curriculumData)
            ? curriculumData
            : [];

        setQuestions(loadedQuestions);
        setCurriculum(loadedCurriculum);
      } catch (err) {
        if (mounted) {
          setError(
            err.message || "Failed to load practice questions."
          );
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadPracticeData();

    return () => {
      mounted = false;
    };
  }, [reloadKey]);

  // ==================================================
  // BUILD CURRICULUM LOOKUP MAPS
  // ==================================================

  const subjectLookup = useMemo(() => {
    const lookup = new Map();

    curriculum.forEach((theme) => {
      const themeId = getId(theme);
      const themeName = getName(theme, "Untitled theme");

      (theme.subjects || []).forEach((subject) => {
        const subjectId = getId(subject);
        const subjectName = getName(subject, "Untitled course");

        const entry = {
          theme,
          subject,
        };

        if (subjectId) {
          lookup.set(`id:${subjectId}`, entry);
        }

        lookup.set(
          `name:${normalizeName(subjectName)}`,
          entry
        );
      });

      if (themeId) {
        lookup.set(`theme:${themeId}`, theme);
      }

      lookup.set(
        `theme-name:${normalizeName(themeName)}`,
        theme
      );
    });

    return lookup;
  }, [curriculum]);

  // ==================================================
  // BUILD THEME → COURSE → TOPIC HIERARCHY
  // ==================================================

  const hierarchy = useMemo(() => {
    const themeMap = new Map();

    // STEP 1: Add curriculum themes, courses, and topics.

    curriculum.forEach((theme) => {
      const themeName = getName(theme, "Untitled theme");
      const themeId = getId(theme);
      const themeKey = getKey(themeId, themeName, "theme");

      const themeEntry = {
        id: themeKey,
        name: themeName,
        subjects: new Map(),
      };

      (theme.subjects || []).forEach((subject) => {
        const subjectName = getName(subject, "Untitled course");
        const subjectId = getId(subject);
        const subjectKey = getKey(
          subjectId,
          subjectName,
          "subject"
        );

        const subjectEntry = {
          id: subjectKey,
          name: subjectName,
          topics: new Map(),
        };

        (subject.topics || []).forEach((topic) => {
          const topicName = getName(topic, "Untitled topic");
          const topicId = getId(topic);
          const topicKey = getKey(
            topicId,
            topicName,
            "topic"
          );

          subjectEntry.topics.set(topicKey, {
            id: topicKey,
            name: topicName,
            questions: [],
          });
        });

        themeEntry.subjects.set(subjectKey, subjectEntry);
      });

      themeMap.set(themeKey, themeEntry);
    });

    // STEP 2: Connect published questions to the curriculum.

    questions.forEach((question) => {
      const subjectValue =
        question.subjectRef || question.subject;

      const themeValue =
        question.themeRef || question.theme;

      const topicValue =
        question.topicRef || question.topic;

      const subjectId = getId(subjectValue);

      const subjectName = getName(
        subjectValue,
        "Unassigned course"
      );

      // Find the course by ID first, then by name.

      const subjectEntry =
        (subjectId
          ? subjectLookup.get(`id:${subjectId}`)
          : null) ||
        subjectLookup.get(
          `name:${normalizeName(subjectName)}`
        );

      const matchedSubject = subjectEntry?.subject;
      const matchedTheme = subjectEntry?.theme;

      const resolvedSubjectName = getName(
        matchedSubject,
        subjectName
      );

      const resolvedSubjectId =
        getId(matchedSubject) || subjectId;

      // Find the theme.

      const themeId = getId(themeValue);

      const matchedThemeById = themeId
        ? subjectLookup.get(`theme:${themeId}`)
        : null;

      const matchedThemeByName = subjectLookup.get(
        `theme-name:${normalizeName(
          getName(themeValue, "")
        )}`
      );

      const resolvedTheme =
        matchedTheme ||
        matchedThemeById ||
        matchedThemeByName;

      const themeName = getName(
        resolvedTheme,
        getName(themeValue, "Other questions")
      );

      const resolvedThemeId =
        getId(resolvedTheme) || themeId;

      const themeKey = getKey(
        resolvedThemeId,
        themeName,
        "theme"
      );

      // Create a theme if a question is not assigned to one.

      if (!themeMap.has(themeKey)) {
        themeMap.set(themeKey, {
          id: themeKey,
          name: themeName,
          subjects: new Map(),
        });
      }

      const themeEntry = themeMap.get(themeKey);

      // Find or create the course.

      const subjectKey = getKey(
        resolvedSubjectId,
        resolvedSubjectName,
        "subject"
      );

      if (!themeEntry.subjects.has(subjectKey)) {
        themeEntry.subjects.set(subjectKey, {
          id: subjectKey,
          name: resolvedSubjectName,
          topics: new Map(),
        });
      }

      const courseEntry = themeEntry.subjects.get(subjectKey);

      // Find the topic.

      const topicId = getId(topicValue);

      const topicName = getName(
        topicValue,
        "General questions"
      );

      let matchedTopic = null;

      if (matchedSubject) {
        const curriculumTopics = matchedSubject.topics || [];

        matchedTopic =
          curriculumTopics.find(
            (topic) =>
              topicId && getId(topic) === topicId
          ) ||
          curriculumTopics.find(
            (topic) =>
              normalizeName(getName(topic)) ===
              normalizeName(topicName)
          );
      }

      const resolvedTopicName = getName(
        matchedTopic,
        topicName
      );

      const resolvedTopicId =
        getId(matchedTopic) || topicId;

      const topicKey = getKey(
        resolvedTopicId,
        resolvedTopicName,
        "topic"
      );

      if (!courseEntry.topics.has(topicKey)) {
        courseEntry.topics.set(topicKey, {
          id: topicKey,
          name: resolvedTopicName,
          questions: [],
        });
      }

      courseEntry.topics.get(topicKey).questions.push(
        question
      );
    });

    // STEP 3: Convert Maps into arrays for React.

    return Array.from(themeMap.values()).map((theme) => ({
      ...theme,
      subjects: Array.from(theme.subjects.values()).map(
        (subject) => ({
          ...subject,
          topics: Array.from(subject.topics.values()),
        })
      ),
    }));
  }, [curriculum, questions, subjectLookup]);

  // ==================================================
  // FIND CURRENT CURRICULUM SELECTIONS
  // ==================================================

  const currentTheme = hierarchy.find(
    (theme) => theme.id === selectedTheme
  );

  const currentSubject = currentTheme?.subjects.find(
    (subject) => subject.id === selectedSubject
  );

  const currentTopic = currentSubject?.topics.find(
    (topic) => topic.id === selectedTopic
  );

  // ==================================================
  // FILTER QUESTIONS
  // ==================================================

  const filteredQuestions = useMemo(() => {
    if (!currentTopic) return [];

    if (difficulty === "all") {
      return currentTopic.questions;
    }

    return currentTopic.questions.filter(
      (question) =>
        getDifficulty(question) === difficulty
    );
  }, [currentTopic, difficulty]);

  const currentQuestion = sessionQuestions[currentIndex];

  const currentOptions = getOptions(currentQuestion);

  // ==================================================
  // SESSION MANAGEMENT
  // ==================================================

  function resetSession() {
    setSessionQuestions([]);
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setAnswerResult(null);
    setCompletedResults([]);
    setSessionStarted(false);
    setSessionFinished(false);
    setIsSubmitting(false);
    setSubmitError("");
  }

  function openTheme(themeId) {
    resetSession();
    setSelectedTheme(themeId);
    setSelectedSubject("");
    setSelectedTopic("");
  }

  function openSubject(subjectId) {
    resetSession();
    setSelectedSubject(subjectId);
    setSelectedTopic("");
  }

  function openTopic(topicId) {
    resetSession();
    setSelectedTopic(topicId);
  }

  function goBack() {
    if (sessionStarted || sessionFinished) {
      resetSession();
      return;
    }

    if (selectedTopic) {
      setSelectedTopic("");
    } else if (selectedSubject) {
      setSelectedSubject("");
    } else if (selectedTheme) {
      setSelectedTheme("");
    }
  }

  function startPractice() {
    if (filteredQuestions.length === 0) return;

    setSessionQuestions([...filteredQuestions]);
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setAnswerResult(null);
    setCompletedResults([]);
    setSessionStarted(true);
    setSessionFinished(false);
    setSubmitError("");
  }

  // ==================================================
  // SUBMIT ANSWER
  // ==================================================

  async function checkAnswer() {
    if (
      selectedAnswer === null ||
      answerResult ||
      isSubmitting ||
      !currentQuestion
    ) {
      return;
    }

    const questionId =
      currentQuestion._id || currentQuestion.id;

    if (!questionId) {
      setSubmitError(
        "This question has no valid ID. Please contact the administrator."
      );
      return;
    }

    try {
      setIsSubmitting(true);
      setSubmitError("");

      const response = await submitQuestionAnswer(
        questionId,
        selectedAnswer
      );

      const result = {
        isCorrect: Boolean(response?.isCorrect),
        correctAnswer: response?.correctAnswer,
        explanation: response?.explanation || "",
      };

      setAnswerResult(result);

      setCompletedResults((previous) => [
        ...previous,
        {
          questionId,
          isCorrect: result.isCorrect,
        },
      ]);
    } catch (err) {
      setSubmitError(
        err.message ||
          "Failed to submit your answer. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  // ==================================================
  // NEXT QUESTION
  // ==================================================

  function nextQuestion() {
    if (!answerResult) return;

    if (currentIndex === sessionQuestions.length - 1) {
      setSessionFinished(true);
      return;
    }

    setCurrentIndex((previous) => previous + 1);
    setSelectedAnswer(null);
    setAnswerResult(null);
    setSubmitError("");
  }

  // ==================================================
  // SESSION STATISTICS
  // ==================================================

  const totalAnswered = completedResults.length;

  const correctCount = completedResults.filter(
    (result) => result.isCorrect
  ).length;

  const accuracy =
    totalAnswered > 0
      ? Math.round(
          (correctCount / totalAnswered) * 100
        )
      : 0;

  const sessionProgress =
    sessionQuestions.length > 0
      ? Math.round(
          (
            (currentIndex + (answerResult ? 1 : 0)) /
            sessionQuestions.length
          ) * 100
        )
      : 0;

  const totalCurriculumQuestions = questions.length;

  // ==================================================
  // LOADING STATE
  // ==================================================

  if (loading) {
    return (
      <section className="practice-page">
        <div className="practice-loading">
          <div className="practice-loading-spinner" />
          <h2>Preparing your Practice Center</h2>
          <p>
            Loading your curriculum and published questions...
          </p>
        </div>
      </section>
    );
  }

  // ==================================================
  // ERROR STATE
  // ==================================================

  if (error) {
    return (
      <section className="practice-page">
        <div className="practice-error">
          <span className="practice-state-icon">!</span>
          <h2>Unable to load Practice Center</h2>
          <p>{error}</p>

          <button
            type="button"
            className="practice-start-button"
            onClick={() =>
              setReloadKey((previous) => previous + 1)
            }
          >
            Try Again
          </button>
        </div>
      </section>
    );
  }

  // ==================================================
  // PAGE HEADER
  // ==================================================

  return (
    <section className="practice-page">
      <div className="practice-heading">
        <div>
          <span className="practice-eyebrow">
            YOUR LEARNING WORKSPACE
          </span>

          <h1>Practice Center</h1>

          <p>
            Master Computer Science step by step. Choose a
            theme, explore its courses, and practice one topic
            at a time.
          </p>
        </div>

        <div className="practice-session-badge">
          <span className="practice-session-dot" />
          PRACTICE MODE
        </div>
      </div>

      {/* OVERVIEW STATISTICS */}

      <div className="practice-overview">
        <div className="practice-overview-item">
          <span className="practice-overview-icon">▤</span>
          <div>
            <span>PUBLISHED QUESTIONS</span>
            <strong>{totalCurriculumQuestions}</strong>
          </div>
        </div>

        <div className="practice-overview-item">
          <span className="practice-overview-icon green">
            ✓
          </span>
          <div>
            <span>AVAILABLE THEMES</span>
            <strong>{hierarchy.length}</strong>
          </div>
        </div>

        <div className="practice-overview-item">
          <span className="practice-overview-icon purple">
            ◎
          </span>
          <div>
            <span>SESSION ACCURACY</span>
            <strong>
              {sessionStarted || sessionFinished
                ? `${accuracy}%`
                : "—"}
            </strong>
          </div>
        </div>
      </div>

      {/* BREADCRUMB NAVIGATION */}

      {(selectedTheme ||
        selectedSubject ||
        selectedTopic ||
        sessionStarted ||
        sessionFinished) && (
        <div className="practice-breadcrumb">
          <button
            type="button"
            onClick={() => {
              resetSession();
              setSelectedTheme("");
              setSelectedSubject("");
              setSelectedTopic("");
            }}
          >
            All Themes
          </button>

          {selectedTheme && (
            <>
              <span>/</span>
              <button
                type="button"
                onClick={() => {
                  resetSession();
                  setSelectedSubject("");
                  setSelectedTopic("");
                }}
              >
                {currentTheme?.name || "Theme"}
              </button>
            </>
          )}

          {selectedSubject && (
            <>
              <span>/</span>
              <button
                type="button"
                onClick={() => {
                  resetSession();
                  setSelectedTopic("");
                }}
              >
                {currentSubject?.name || "Course"}
              </button>
            </>
          )}

          {selectedTopic && (
            <>
              <span>/</span>
              <span className="practice-breadcrumb-current">
                {currentTopic?.name || "Topic"}
              </span>
            </>
          )}
        </div>
      )}

      {/* BACK BUTTON */}

      {(selectedTheme ||
        selectedSubject ||
        selectedTopic ||
        sessionStarted ||
        sessionFinished) && (
        <button
          type="button"
          className="practice-back-button"
          onClick={goBack}
        >
          <span>←</span>
          {sessionStarted || sessionFinished
            ? "Back to topic"
            : selectedTopic
              ? "Back to courses"
              : selectedSubject
                ? "Back to themes"
                : "All themes"}
        </button>
      )}

      {/* ==========================================
          LEVEL 1: THEME SELECTION
      ========================================== */}

      {!selectedTheme &&
        !sessionStarted &&
        !sessionFinished && (
          <div className="practice-hierarchy-section">
            <div className="practice-section-heading">
              <div>
                <span className="practice-section-label">
                  STEP 01 — CHOOSE YOUR DIRECTION
                </span>

                <h2>Explore Computer Science Themes</h2>

                <p>
                  Start by choosing a major area of Computer
                  Science.
                </p>
              </div>

              <span className="practice-count-badge">
                {hierarchy.length} Themes
              </span>
            </div>

            {hierarchy.length === 0 ? (
              <div className="practice-empty-state">
                <h3>No curriculum available</h3>
                <p>
                  Themes and courses will appear here when the
                  curriculum is available.
                </p>
              </div>
            ) : (
              <div className="practice-hierarchy-grid">
                {hierarchy.map((theme, index) => {
                  const courseCount = theme.subjects.length;

                  const questionCount = theme.subjects.reduce(
                    (total, subject) =>
                      total +
                      subject.topics.reduce(
                        (sum, topic) =>
                          sum + topic.questions.length,
                        0
                      ),
                    0
                  );

                  return (
                    <button
                      type="button"
                      className="practice-hierarchy-card"
                      key={theme.id}
                      onClick={() => openTheme(theme.id)}
                    >
                      <span className="practice-card-number">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      <span className="practice-card-icon">
                        {["⌘", "⌨", "◈", "✦", "▣", "λ"][
                          index % 6
                        ]}
                      </span>

                      <span className="practice-card-title">
                        {theme.name}
                      </span>

                      <span className="practice-card-meta">
                        {courseCount} Courses
                        <span>•</span>
                        {questionCount} Questions
                      </span>

                      <span className="practice-card-arrow">
                        →
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

      {/* ==========================================
          LEVEL 2: COURSE SELECTION
      ========================================== */}

      {selectedTheme &&
        !selectedSubject &&
        !sessionStarted &&
        !sessionFinished && (
          <div className="practice-hierarchy-section">
            <div className="practice-section-heading">
              <div>
                <span className="practice-section-label">
                  STEP 02 — SELECT A COURSE
                </span>

                <h2>{currentTheme?.name}</h2>

                <p>
                  Choose a course to explore its topics and
                  available practice questions.
                </p>
              </div>

              <span className="practice-count-badge">
                {currentTheme?.subjects.length || 0} Courses
              </span>
            </div>

            {!currentTheme?.subjects.length ? (
              <div className="practice-empty-state">
                <h3>No courses available</h3>
                <p>
                  Courses for this theme have not been added
                  yet.
                </p>
              </div>
            ) : (
              <div className="practice-hierarchy-grid">
                {currentTheme.subjects.map(
                  (subject, index) => {
                    const questionCount =
                      subject.topics.reduce(
                        (total, topic) =>
                          total + topic.questions.length,
                        0
                      );

                    return (
                      <button
                        type="button"
                        className="practice-hierarchy-card"
                        key={subject.id}
                        onClick={() =>
                          openSubject(subject.id)
                        }
                      >
                        <span className="practice-card-number">
                          {String(index + 1).padStart(2, "0")}
                        </span>

                        <span className="practice-card-icon">
                          ▤
                        </span>

                        <span className="practice-card-title">
                          {subject.name}
                        </span>

                        <span className="practice-card-meta">
                          {subject.topics.length} Topics
                          <span>•</span>
                          {questionCount} Questions
                        </span>

                        <span className="practice-card-arrow">
                          →
                        </span>
                      </button>
                    );
                  }
                )}
              </div>
            )}
          </div>
        )}

      {/* ==========================================
          LEVEL 3: TOPIC SELECTION
      ========================================== */}

      {selectedSubject &&
        !selectedTopic &&
        !sessionStarted &&
        !sessionFinished && (
          <div className="practice-hierarchy-section">
            <div className="practice-section-heading">
              <div>
                <span className="practice-section-label">
                  STEP 03 — CHOOSE A TOPIC
                </span>

                <h2>{currentSubject?.name}</h2>

                <p>
                  Select a topic and start practicing its
                  published questions.
                </p>
              </div>

              <span className="practice-count-badge">
                {currentSubject?.topics.length || 0} Topics
              </span>
            </div>

            {!currentSubject?.topics.length ? (
              <div className="practice-empty-state">
                <h3>No topics available</h3>
                <p>
                  Topics for this course have not been added
                  yet.
                </p>
              </div>
            ) : (
              <div className="practice-topic-list">
                {currentSubject.topics.map(
                  (topic, index) => (
                    <button
                      type="button"
                      className="practice-topic-card"
                      key={topic.id}
                      onClick={() => openTopic(topic.id)}
                    >
                      <span className="practice-topic-number">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      <span className="practice-topic-info">
                        <strong>{topic.name}</strong>
                        <small>
                          {topic.questions.length} Published
                          Questions
                        </small>
                      </span>

                      <span className="practice-topic-action">
                        Practice →
                      </span>
                    </button>
                  )
                )}
              </div>
            )}
          </div>
        )}

      {/* ==========================================
          TOPIC OVERVIEW AND SESSION SETTINGS
      ========================================== */}

      {selectedTopic &&
        !sessionStarted &&
        !sessionFinished && (
          <div className="practice-topic-overview">
            <div className="practice-topic-summary">
              <span className="practice-section-label">
                READY TO PRACTICE?
              </span>

              <h2>{currentTopic?.name}</h2>

              <p>
                {currentSubject?.name} · {currentTheme?.name}
              </p>

              <div className="practice-topic-stat-row">
                <div>
                  <strong>
                    {currentTopic?.questions.length || 0}
                  </strong>
                  <span>Available Questions</span>
                </div>

                <div>
                  <strong>
                    {currentTopic?.questions.filter(
                      (q) => getDifficulty(q) === "easy"
                    ).length || 0}
                  </strong>
                  <span>Easy</span>
                </div>

                <div>
                  <strong>
                    {currentTopic?.questions.filter(
                      (q) => getDifficulty(q) === "medium"
                    ).length || 0}
                  </strong>
                  <span>Medium</span>
                </div>

                <div>
                  <strong>
                    {currentTopic?.questions.filter(
                      (q) => getDifficulty(q) === "hard"
                    ).length || 0}
                  </strong>
                  <span>Hard</span>
                </div>
              </div>
            </div>

            <div className="practice-session-settings">
              <h3>Customize your practice</h3>

              <label htmlFor="practice-difficulty">
                Select difficulty level
              </label>

              <select
                id="practice-difficulty"
                className="practice-difficulty-select"
                value={difficulty}
                onChange={(event) =>
                  setDifficulty(event.target.value)
                }
              >
                <option value="all">
                  All Difficulty Levels
                </option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>

              <p className="practice-available-count">
                {filteredQuestions.length} questions match your
                selection.
              </p>

              <button
                type="button"
                className="practice-start-button"
                onClick={startPractice}
                disabled={filteredQuestions.length === 0}
              >
                Start Practice Session
                <span>→</span>
              </button>

              {filteredQuestions.length === 0 && (
                <p className="practice-no-questions">
                  No published questions are available for this
                  difficulty in the selected topic.
                </p>
              )}
            </div>
          </div>
        )}

      {/* ==========================================
          ACTIVE PRACTICE SESSION
      ========================================== */}

      {sessionStarted &&
        !sessionFinished &&
        currentQuestion && (
          <div className="practice-workspace">
            <div className="practice-workspace-header">
              <div>
                <span className="practice-section-label">
                  YOUR PRACTICE SESSION
                </span>
                <h2>Test your knowledge</h2>
              </div>

              <span className="practice-question-counter">
                QUESTION {currentIndex + 1} OF{" "}
                {sessionQuestions.length}
              </span>
            </div>

            {/* SESSION PROGRESS */}

            <div className="practice-progress-section">
              <div className="practice-progress-track">
                <div
                  className="practice-progress-fill"
                  style={{
                    width: `${sessionProgress}%`,
                  }}
                />
              </div>

              <span>{sessionProgress}% completed</span>
            </div>

            {/* QUESTION */}

            <div className="practice-question-content">
              <div className="practice-question-meta">
                <span className="practice-subject-badge">
                  {getName(
                    currentQuestion.subjectRef,
                    getName(
                      currentQuestion.subject,
                      currentSubject?.name || "Course"
                    )
                  )}
                </span>

                <span
                  className={`practice-difficulty ${getDifficulty(
                    currentQuestion
                  )}`}
                >
                  {getDifficulty(currentQuestion)}
                </span>

                <span className="practice-topic-badge">
                  {getName(
                    currentQuestion.topicRef,
                    getName(
                      currentQuestion.topic,
                      currentTopic?.name || "Topic"
                    )
                  )}
                </span>
              </div>

              <div className="practice-question-title">
                <span className="practice-question-label">
                  QUESTION{" "}
                  {String(currentIndex + 1).padStart(2, "0")}
                </span>

                <h2>
                  {currentQuestion.questionText ||
                    "Question text is unavailable."}
                </h2>

                <p>
                  Select the correct answer from the options
                  below.
                </p>
              </div>

              {/* ANSWER OPTIONS */}

              <div className="answer-options">
                {currentOptions.map((option, index) => {
                  const isSelected =
                    selectedAnswer === index;

                  const correctIndex = getCorrectIndex(
                    answerResult?.correctAnswer
                  );

                  const isCorrectOption =
                    Boolean(answerResult) &&
                    correctIndex === index;

                  let optionClass = "";

                  if (isSelected) {
                    optionClass = "selected";
                  }

                  if (
                    answerResult &&
                    isCorrectOption
                  ) {
                    optionClass = "correct";
                  } else if (
                    answerResult &&
                    isSelected &&
                    !answerResult.isCorrect
                  ) {
                    optionClass = "incorrect";
                  }

                  return (
                    <button
                      type="button"
                      key={`${currentQuestion._id || currentQuestion.id}-${index}`}
                      className={`practice-option ${optionClass}`}
                      onClick={() => {
                        if (
                          !answerResult &&
                          !isSubmitting
                        ) {
                          setSelectedAnswer(index);
                        }
                      }}
                      disabled={
                        Boolean(answerResult) ||
                        isSubmitting
                      }
                    >
                      <span className="option-letter">
                        {String.fromCharCode(65 + index)}
                      </span>

                      <span className="option-text">
                        {getOptionText(option)}
                      </span>

                      <span className="option-indicator">
                        {answerResult && isCorrectOption
                          ? "✓"
                          : isSelected
                            ? "●"
                            : ""}
                      </span>
                    </button>
                  );
                })}
              </div>

              {currentOptions.length === 0 && (
                <div className="practice-submit-error">
                  This question has no available answer options.
                  Please contact the administrator.
                </div>
              )}

              {/* SUBMISSION ERROR */}

              {submitError && (
                <div className="practice-submit-error">
                  {submitError}
                </div>
              )}

              {/* ANSWER FEEDBACK */}

              {answerResult && (
                <div
                  className={`practice-feedback ${
                    answerResult.isCorrect
                      ? "feedback-correct"
                      : "feedback-incorrect"
                  }`}
                >
                  <div className="feedback-heading">
                    <span className="feedback-icon">
                      {answerResult.isCorrect ? "✓" : "!"}
                    </span>

                    <div>
                      <strong>
                        {answerResult.isCorrect
                          ? "Excellent! Correct answer."
                          : "Not quite. Keep learning!"}
                      </strong>

                      <p>
                        {answerResult.isCorrect
                          ? "You selected the correct answer."
                          : `The correct answer is ${
                              correctIndex >= 0 &&
                              currentOptions[correctIndex] !==
                                undefined
                                ? getOptionText(
                                    currentOptions[correctIndex]
                                  )
                                : "not available"
                            }.`}
                      </p>
                    </div>
                  </div>

                  <div className="feedback-explanation">
                    <strong>Explanation</strong>

                    <p>
                      {answerResult.explanation ||
                        "No explanation is available for this question."}
                    </p>
                  </div>
                </div>
              )}

              {/* SESSION ACTIONS */}

              <div className="practice-actions">
                {!answerResult ? (
                  <button
                    type="button"
                    className="check-answer"
                    onClick={checkAnswer}
                    disabled={
                      selectedAnswer === null ||
                      isSubmitting ||
                      currentOptions.length === 0
                    }
                  >
                    {isSubmitting
                      ? "Submitting..."
                      : "Check Answer"}
                    <span>
                      {isSubmitting ? "..." : "→"}
                    </span>
                  </button>
                ) : (
                  <div className="practice-result-actions">
                    <button
                      type="button"
                      className="next-question"
                      onClick={nextQuestion}
                    >
                      {currentIndex ===
                      sessionQuestions.length - 1
                        ? "Finish Session"
                        : "Next Question"}
                      <span>→</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="practice-tip">
              <span className="practice-tip-icon">✦</span>

              <div>
                <strong>Learning tip</strong>
                <p>
                  Understand why an answer is correct. This
                  will help you solve similar questions in your
                  exit examination.
                </p>
              </div>
            </div>
          </div>
        )}

      {/* ==========================================
          SESSION COMPLETION
      ========================================== */}

      {sessionFinished && (
        <div className="practice-completion">
          <div className="practice-completion-icon">
            ✓
          </div>

          <span className="practice-section-label">
            SESSION COMPLETED
          </span>

          <h2>
            Great work! You finished this practice session.
          </h2>

          <p>
            You have completed the questions in{" "}
            {currentTopic?.name || "your selected topic"}.
            Review your results and continue learning.
          </p>

          <div className="practice-completion-stats">
            <div>
              <strong>{totalAnswered}</strong>
              <span>Answered</span>
            </div>

            <div>
              <strong>{correctCount}</strong>
              <span>Correct</span>
            </div>

            <div>
              <strong>
                {totalAnswered - correctCount}
              </strong>
              <span>Incorrect</span>
            </div>

            <div>
              <strong>{accuracy}%</strong>
              <span>Accuracy</span>
            </div>
          </div>

          <div className="practice-completion-actions">
            <button
              type="button"
              className="practice-retry"
              onClick={resetSession}
            >
              Back to Topic
            </button>

            <button
              type="button"
              className="next-question"
              onClick={startPractice}
            >
              Practice Again
              <span>→</span>
            </button>
          </div>
        </div>
      )}

      {/* Handle an unexpected empty session state. */}

      {sessionStarted &&
        !sessionFinished &&
        !currentQuestion && (
          <div className="practice-empty-state">
            <h3>Question unavailable</h3>
            <p>
              There are no questions available in this session.
            </p>

            <button
              type="button"
              className="practice-start-button"
              onClick={resetSession}
            >
              Back to Topic
            </button>
          </div>
        )}
    </section>
  );
}

export default Practice;
