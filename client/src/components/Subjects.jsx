import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import {
  getCurriculum,
  getLearningMaterialsByTopic,
  getLearningMaterialById,
  getMyMaterialProgress,
  markMaterialCompleted,
} from "../services/api";

import "./Subjects.css";

const subjectStyles = [
  { icon: "💻", color: "blue" },
  { icon: "⚙️", color: "purple" },
  { icon: "🌐", color: "green" },
  { icon: "🖥️", color: "orange" },
  { icon: "🗄️", color: "pink" },
  { icon: "🧠", color: "cyan" },
];

// ========================================
// HEADING HELPERS
// ========================================

function createHeadingSlug(text) {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-");
}

// Extract actual text from React Markdown heading children.
function getMarkdownText(children) {
  if (typeof children === "string" || typeof children === "number") {
    return String(children);
  }

  if (Array.isArray(children)) {
    return children.map(getMarkdownText).join("");
  }

  if (children && typeof children === "object" && children.props) {
    return getMarkdownText(children.props.children);
  }

  return "";
}

function getItemText(item) {
  if (typeof item === "string") return item;

  if (!item || typeof item !== "object") return "";

  return item.title || item.name || item.text || item.outcome || "";
}

function getSubjectDescription(subject, theme) {
  if (subject.description) return subject.description;

  return `Explore ${subject.name} and build your knowledge in ${theme.name}.`;
}

// ========================================
// SUBJECTS COMPONENT
// ========================================

function Subjects() {
  const [curriculum, setCurriculum] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedMaterial, setSelectedMaterial] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Topic learning materials
  const [topicMaterials, setTopicMaterials] = useState({});
  const [materialsLoading, setMaterialsLoading] = useState({});
  const [materialsErrors, setMaterialsErrors] = useState({});
  // Previous / Next material navigation
  const [navigationMaterials, setNavigationMaterials] = useState([]);

  // Individual material reader
  const [materialLoading, setMaterialLoading] = useState(false);
  const [materialError, setMaterialError] = useState("");
  const materialReaderRef = useRef(null);
  // Reading progress
  const [readingProgress, setReadingProgress] = useState(0);
  // Learning material completion
  const [completedMaterials, setCompletedMaterials] = useState([]);
  const [completionLoading, setCompletionLoading] = useState(false);
  const [completionError, setCompletionError] = useState("");

  // ========================================
  // MATERIAL TABLE OF CONTENTS
  // ========================================

  const materialHeadings = useMemo(() => {
    const content = selectedMaterial?.content || "";

    const lines = content.split("\n");
    const headings = [];
    const occurrences = new Map();

    lines.forEach((line) => {
      const match = line.match(/^(#{1,3})\s+(.+)$/);

      if (!match) return;

      const level = match[1].length;
      const title = match[2].replace(/[*_`~]/g, "").trim();

      const slug = createHeadingSlug(title);
      const count = occurrences.get(slug) || 0;

      occurrences.set(slug, count + 1);

      headings.push({
        title,
        level,
        id: `${slug}-${count}`,
      });
    });

    return headings;
  }, [selectedMaterial?.content]);

  // ========================================
  // AUTOMATICALLY SCROLL TO MATERIAL
  // ========================================

  useEffect(() => {
    if (selectedMaterial && materialReaderRef.current) {
      materialReaderRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  }, [selectedMaterial]);

  // ========================================
  // TRACK READING PROGRESS
  // ========================================

  useEffect(() => {
    if (!selectedMaterial) {
      setReadingProgress(0);
      return;
    }

    const handleScroll = () => {
      const reader = materialReaderRef.current;

      if (!reader) return;

      const readerTop = reader.getBoundingClientRect().top + window.scrollY;

      const readerHeight = reader.offsetHeight;

      const readerBottom = readerTop + readerHeight;

      const viewportBottom = window.scrollY + window.innerHeight;

      const totalScrollableDistance = readerHeight - window.innerHeight;

      if (totalScrollableDistance <= 0) {
        setReadingProgress(0);
        return;
      }

      const currentDistance = window.scrollY - readerTop;

      const progress = Math.min(
        100,
        Math.max(0, (currentDistance / totalScrollableDistance) * 100),
      );

      setReadingProgress(Math.round(progress));
    };

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    window.addEventListener("resize", handleScroll);

    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [selectedMaterial]);

  // ========================================
  // LOAD CURRICULUM
  // ========================================

  useEffect(() => {
    let isMounted = true;

    const loadCurriculum = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getCurriculum();

        if (!response.success) {
          throw new Error(response.message || "Unable to load the curriculum.");
        }

        if (isMounted) {
          setCurriculum(response.curriculum || []);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err.message || "Something went wrong while loading subjects.",
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadCurriculum();

    return () => {
      isMounted = false;
    };
  }, []);

  // ========================================
  // LOAD SAVED MATERIAL COMPLETION PROGRESS
  // ========================================

  useEffect(() => {
    let isMounted = true;

    const loadMaterialProgress = async () => {
      try {
        const response = await getMyMaterialProgress();

        if (!response.success) {
          throw new Error(
            response.message || "Unable to load material progress.",
          );
        }

        if (isMounted) {
          const completedIds = (response.progress || [])
            .filter((record) => record.isCompleted && record.material)
            .map((record) => record.material._id);

          setCompletedMaterials(completedIds);
        }
      } catch (err) {
        if (isMounted) {
          console.error("Load material progress error:", err);
        }
      }
    };

    loadMaterialProgress();

    return () => {
      isMounted = false;
    };
  }, []);

  // ========================================
  // LOAD PUBLISHED MATERIALS FOR A TOPIC
  // ========================================

  const loadTopicMaterials = async (topicId) => {
    if (!topicId) return;

    if (Object.prototype.hasOwnProperty.call(topicMaterials, topicId)) {
      return;
    }

    if (materialsLoading[topicId]) {
      return;
    }

    try {
      setMaterialsLoading((previous) => ({
        ...previous,
        [topicId]: true,
      }));

      setMaterialsErrors((previous) => ({
        ...previous,
        [topicId]: "",
      }));

      const response = await getLearningMaterialsByTopic(topicId);

      if (!response.success) {
        throw new Error(
          response.message || "Unable to load learning materials.",
        );
      }

      setTopicMaterials((previous) => ({
        ...previous,
        [topicId]: response.materials || [],
      }));
    } catch (err) {
      setMaterialsErrors((previous) => ({
        ...previous,
        [topicId]: err.message || "Unable to load learning materials.",
      }));
    } finally {
      setMaterialsLoading((previous) => ({
        ...previous,
        [topicId]: false,
      }));
    }
  };

  // ========================================
  // OPEN A LEARNING MATERIAL
  // ========================================

  const openMaterial = async (materialId, materials = []) => {
    setNavigationMaterials(materials);
    try {
      setMaterialLoading(true);
      setMaterialError("");
      setSelectedMaterial(null);
      setNavigationMaterials((previous) => {
        return previous;
      });

      const response = await getLearningMaterialById(materialId);

      if (!response.success || !response.material) {
        throw new Error(
          response.message || "Unable to open this learning material.",
        );
      }

      setSelectedMaterial(response.material);
    } catch (err) {
      setMaterialError(
        err.message || "Something went wrong while opening this material.",
      );
    } finally {
      setMaterialLoading(false);
    }
  };

  const closeMaterial = () => {
    setSelectedMaterial(null);
    setMaterialError("");
  };

  // ========================================
  // MARK LEARNING MATERIAL AS COMPLETED
  // ========================================

  const handleMarkMaterialCompleted = async () => {
    if (!selectedMaterial?._id) return;

    if (completedMaterials.includes(selectedMaterial._id)) {
      return;
    }

    try {
      setCompletionLoading(true);
      setCompletionError("");

      const response = await markMaterialCompleted(selectedMaterial._id);

      if (!response.success) {
        throw new Error(
          response.message || "Unable to mark this material as completed.",
        );
      }

      setCompletedMaterials((previous) =>
        previous.includes(selectedMaterial._id)
          ? previous
          : [...previous, selectedMaterial._id],
      );
    } catch (err) {
      setCompletionError(
        err.message || "Something went wrong while saving completion.",
      );
    } finally {
      setCompletionLoading(false);
    }
  };
  // ========================================
  // PREVIOUS / NEXT MATERIAL NAVIGATION
  // ========================================

  const currentMaterialIndex = navigationMaterials.findIndex(
    (material) => material._id === selectedMaterial?._id,
  );

  const previousMaterial =
    currentMaterialIndex > 0
      ? navigationMaterials[currentMaterialIndex - 1]
      : null;

  const nextMaterial =
    currentMaterialIndex >= 0 &&
    currentMaterialIndex < navigationMaterials.length - 1
      ? navigationMaterials[currentMaterialIndex + 1]
      : null;

  const navigateMaterial = (material) => {
    if (!material?._id) return;

    openMaterial(material._id, navigationMaterials);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // ========================================
  // CURRICULUM STATISTICS
  // ========================================

  const totalSubjects = useMemo(() => {
    return curriculum.reduce(
      (total, theme) => total + (theme.subjects?.length || 0),
      0,
    );
  }, [curriculum]);

  // ========================================
  // SEARCH CURRICULUM
  // ========================================

  const filteredCurriculum = useMemo(() => {
    const searchTerm = search.trim().toLowerCase();

    if (!searchTerm) return curriculum;

    return curriculum
      .map((theme) => {
        const matchingSubjects = (theme.subjects || []).filter((subject) => {
          const topicText = (subject.topics || [])
            .map((topic) => {
              const subtopics = (topic.subtopics || [])
                .map(getItemText)
                .join(" ");

              const outcomes = (topic.learningOutcomes || [])
                .map(getItemText)
                .join(" ");

              return [
                topic.title,
                topic.name,
                topic.description,
                subtopics,
                outcomes,
              ].join(" ");
            })
            .join(" ");

          const searchableText = [
            theme.name,
            theme.description,
            subject.name,
            subject.description,
            topicText,
          ]
            .join(" ")
            .toLowerCase();

          return searchableText.includes(searchTerm);
        });

        return {
          ...theme,
          subjects: matchingSubjects,
        };
      })
      .filter((theme) => theme.subjects.length > 0);
  }, [curriculum, search]);

  // ========================================
  // OPEN SUBJECT
  // ========================================

  const openSubject = (subject, theme) => {
    setSelectedSubject({
      ...subject,
      themeName: theme.name,
      themeDescription: theme.description,
    });

    setSelectedMaterial(null);
    setMaterialError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  const clearSearch = () => {
    setSearch("");
  };

  // ========================================
  // SUBJECT LIBRARY
  // ========================================

  const renderSubjectLibrary = () => (
    <>
      <div className="subjects-library-heading">
        <div>
          <span className="subjects-section-label">YOUR LEARNING PATH</span>

          <h2>Explore Your Subjects</h2>

          <p>Choose a subject to explore its topics and learning outcomes.</p>
        </div>

        <div className="subjects-count">
          <span>{totalSubjects.toString().padStart(2, "0")}</span>
          <span>AVAILABLE SUBJECTS</span>
        </div>
      </div>

      <div className="subjects-toolbar">
        <div className="subjects-search">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search subjects, topics, or learning outcomes..."
            aria-label="Search subjects and topics"
          />

          {search && (
            <button
              type="button"
              className="subjects-clear"
              onClick={clearSearch}
            >
              Clear
            </button>
          )}
        </div>

        <div className="subjects-toolbar-note">
          <span className="toolbar-dot"></span>
          CURRICULUM LIBRARY
        </div>
      </div>

      {filteredCurriculum.length > 0 ? (
        filteredCurriculum.map((theme, themeIndex) => (
          <section
            className="subjects-theme-section"
            key={theme._id || theme.code || theme.name}
          >
            <div className="subjects-theme-heading">
              <div>
                <span className="subjects-section-label">
                  THEME {String(themeIndex + 1).padStart(2, "0")}
                </span>

                <h2>{theme.name}</h2>

                {theme.description && <p>{theme.description}</p>}
              </div>

              <span className="subjects-theme-count">
                {theme.subjects.length}{" "}
                {theme.subjects.length === 1 ? "SUBJECT" : "SUBJECTS"}
              </span>
            </div>

            <div className="subjects-grid">
              {theme.subjects.map((subject, subjectIndex) => {
                const style =
                  subjectStyles[
                    (themeIndex + subjectIndex) % subjectStyles.length
                  ];

                const topicCount = subject.topics?.length || 0;

                return (
                  <button
                    type="button"
                    className={`subject-card subject-${style.color}`}
                    key={subject._id || subject.code || subject.name}
                    onClick={() => openSubject(subject, theme)}
                    aria-label={`Explore ${subject.name}`}
                  >
                    <div className="subject-card-top">
                      <span className="subject-icon">{style.icon}</span>

                      <span className="subject-code">
                        {(
                          subject.code ||
                          `S${String(subjectIndex + 1).padStart(2, "0")}`
                        ).toString()}
                      </span>
                    </div>

                    <span className="subject-category">{theme.name}</span>

                    <h3>{subject.name}</h3>

                    <p>{getSubjectDescription(subject, theme)}</p>

                    <div className="subject-card-bottom">
                      <span>
                        {topicCount} {topicCount === 1 ? "TOPIC" : "TOPICS"}
                      </span>

                      <span className="subject-arrow" aria-hidden="true">
                        →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        ))
      ) : (
        <div className="subjects-empty">
          <span>⌕</span>

          <h3>No subjects found</h3>

          <p>We couldn't find any subjects or topics matching "{search}".</p>

          <button type="button" onClick={clearSearch}>
            Clear Search
          </button>
        </div>
      )}
    </>
  );

  // ========================================
  // LEARNING MATERIAL READER
  // ========================================

  const renderMaterialReader = () => {
    // Track heading IDs consistently for the Table of Contents.
    const headingOccurrences = new Map();

    const getRenderedHeadingId = (children) => {
      const title = getMarkdownText(children)
        .replace(/[*_`~]/g, "")
        .trim();

      const slug = createHeadingSlug(title);
      const count = headingOccurrences.get(slug) || 0;

      headingOccurrences.set(slug, count + 1);

      return `${slug}-${count}`;
    };

    return (
      <div className="material-reader" ref={materialReaderRef}>
        <div className="material-reading-progress-container">
          <div className="material-reading-progress">
            <div
              className="material-reading-progress-fill"
              style={{ width: `${readingProgress}%` }}
            />
          </div>

          <div className="material-reading-progress-label">
            <span>Reading progress</span>
            <strong>{readingProgress}%</strong>
          </div>
        </div>

        <button
          type="button"
          className="subject-back-button"
          onClick={closeMaterial}
        >
          <span aria-hidden="true">←</span>
          Back to Topics
        </button>

        {materialLoading ? (
          <div className="subjects-status">
            <div className="subjects-loader"></div>
            <h3>Opening learning material...</h3>
            <p>Preparing your study notes.</p>
          </div>
        ) : materialError ? (
          <div className="subjects-status subjects-status-error">
            <span>!</span>
            <h3>Unable to Open Material</h3>
            <p>{materialError}</p>

            <button type="button" onClick={closeMaterial}>
              Return to Topics
            </button>
          </div>
        ) : selectedMaterial ? (
          <>
            <div className="material-reader-header">
              <span className="subjects-section-label">
                {selectedMaterial.subject?.name || selectedSubject.name}
              </span>

              <h2>{selectedMaterial.title}</h2>

              {selectedMaterial.summary && <p>{selectedMaterial.summary}</p>}

              <div className="material-reader-meta">
                {selectedMaterial.module?.title && (
                  <span>Module: {selectedMaterial.module.title}</span>
                )}

                {selectedMaterial.topic?.title && (
                  <span>Topic: {selectedMaterial.topic.title}</span>
                )}
              </div>
            </div>

            {/* ========================================
    MATERIAL COMPLETION
======================================== */}

            <div className="material-completion-section">
              {completedMaterials.includes(selectedMaterial._id) ? (
                <div className="material-completion-success">
                  <span>✓</span>
                  <div>
                    <strong>Material Completed</strong>
                    <p>
                      You have successfully completed this learning material.
                    </p>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  className="material-completion-button"
                  onClick={handleMarkMaterialCompleted}
                  disabled={completionLoading}
                >
                  {completionLoading ? "Saving..." : "✓ Mark as Completed"}
                </button>
              )}

              {completionError && (
                <p className="material-completion-error">{completionError}</p>
              )}
            </div>

            {/* ========================================
                TABLE OF CONTENTS
            ======================================== */}

            {materialHeadings.length > 0 && (
              <div className="material-toc">
                <div className="material-toc-heading">
                  <span>☷</span>

                  <div>
                    <h3>In This Material</h3>
                    <p>Jump directly to a section.</p>
                  </div>
                </div>

                <nav aria-label="Table of contents">
                  {materialHeadings.map((heading, headingIndex) => (
                    <button
                      type="button"
                      key={`${heading.id}-${headingIndex}`}
                      className={`material-toc-link material-toc-level-${heading.level}`}
                      onClick={() => {
                        const headings =
                          materialReaderRef.current?.querySelectorAll(
                            ".material-reader-content h1, .material-reader-content h2, .material-reader-content h3",
                          );

                        const targetHeading = headings?.[headingIndex];

                        targetHeading?.scrollIntoView({
                          behavior: "smooth",
                          block: "start",
                        });
                      }}
                    >
                      <span>{heading.level === 3 ? "↳" : "•"}</span>

                      {heading.title}
                    </button>
                  ))}
                </nav>
              </div>
            )}

            {/* ========================================
                MARKDOWN CONTENT
            ======================================== */}

            <article className="material-reader-content">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  h1: ({ children, ...props }) => {
                    const id = getRenderedHeadingId(children);

                    return (
                      <h1 id={id} {...props}>
                        {children}
                      </h1>
                    );
                  },

                  h2: ({ children, ...props }) => {
                    const id = getRenderedHeadingId(children);

                    return (
                      <h2 id={id} {...props}>
                        {children}
                      </h2>
                    );
                  },

                  h3: ({ children, ...props }) => {
                    const id = getRenderedHeadingId(children);

                    return (
                      <h3 id={id} {...props}>
                        {children}
                      </h3>
                    );
                  },
                }}
              >
                {selectedMaterial.content || ""}
              </ReactMarkdown>
            </article>

            {/* ========================================
    PREVIOUS / NEXT MATERIAL NAVIGATION
======================================== */}

            <div className="material-navigation">
              <button
                type="button"
                className="material-navigation-button material-navigation-previous"
                onClick={() => navigateMaterial(previousMaterial)}
                disabled={!previousMaterial}
              >
                <span>← Previous Material</span>

                <strong>
                  {previousMaterial?.title || "No previous material"}
                </strong>
              </button>

              <button
                type="button"
                className="material-navigation-button material-navigation-next"
                onClick={() => navigateMaterial(nextMaterial)}
                disabled={!nextMaterial}
              >
                <span>Next Material →</span>

                <strong>{nextMaterial?.title || "No next material"}</strong>
              </button>
            </div>

            <button
              type="button"
              className="subject-back-button material-bottom-back"
              onClick={closeMaterial}
            >
              <span aria-hidden="true">←</span>
              Back to Topics
            </button>
          </>
        ) : null}
      </div>
    );
  };

  // ========================================
  // SUBJECT DETAILS
  // ========================================

  const renderSubjectDetails = () => {
    const topics = selectedSubject.topics || [];

    return (
      <div className="subject-details">
        <button
          type="button"
          className="subject-back-button"
          onClick={() => {
            setSelectedSubject(null);
            setSelectedMaterial(null);
          }}
        >
          <span aria-hidden="true">←</span>
          Back to All Subjects
        </button>

        <div className="subject-details-hero">
          <span className="subjects-section-label">
            {selectedSubject.themeName}
          </span>

          <h2>{selectedSubject.name}</h2>

          <p>
            {selectedSubject.description ||
              `Explore the topics and learning outcomes in ${selectedSubject.name}.`}
          </p>

          <div className="subject-details-stats">
            <div>
              <strong>{topics.length}</strong>
              <span>{topics.length === 1 ? "TOPIC" : "TOPICS"}</span>
            </div>

            <div>
              <strong>
                {topics.reduce(
                  (total, topic) => total + (topic.subtopics?.length || 0),
                  0,
                )}
              </strong>
              <span>SUBTOPICS</span>
            </div>

            <div>
              <strong>
                {topics.reduce(
                  (total, topic) =>
                    total + (topic.learningOutcomes?.length || 0),
                  0,
                )}
              </strong>
              <span>LEARNING OUTCOMES</span>
            </div>
          </div>
        </div>

        {selectedMaterial || materialLoading || materialError ? (
          renderMaterialReader()
        ) : (
          <>
            <div className="subject-topics-heading">
              <div>
                <span className="subjects-section-label">SUBJECT CONTENT</span>

                <h3>Topics & Learning Outcomes</h3>

                <p>
                  Expand each topic to explore its subtopics, learning goals,
                  and published study materials.
                </p>
              </div>
            </div>

            {topics.length > 0 ? (
              <div className="subject-topics-list">
                {topics.map((topic, index) => {
                  const subtopics = topic.subtopics || [];
                  const outcomes = topic.learningOutcomes || [];
                  const topicId = topic._id;

                  const materials = topicMaterials[topicId] || [];
                  const isMaterialsLoading = materialsLoading[topicId];
                  const materialsError = materialsErrors[topicId];

                  return (
                    <details
                      className="subject-topic-item"
                      key={topicId || topic.title || index}
                      onToggle={(event) => {
                        if (event.currentTarget.open && topicId) {
                          loadTopicMaterials(topicId);
                        }
                      }}
                    >
                      <summary>
                        <span className="subject-topic-number">
                          {String(index + 1).padStart(2, "0")}
                        </span>

                        <span className="subject-topic-title">
                          <strong>
                            {topic.title || topic.name || `Topic ${index + 1}`}
                          </strong>

                          <small>
                            {subtopics.length} subtopics · {outcomes.length}{" "}
                            learning outcomes
                          </small>
                        </span>

                        <span
                          className="subject-topic-toggle"
                          aria-hidden="true"
                        >
                          +
                        </span>
                      </summary>

                      <div className="subject-topic-content">
                        {topic.description && (
                          <p className="subject-topic-description">
                            {topic.description}
                          </p>
                        )}

                        {subtopics.length > 0 && (
                          <div className="subject-detail-section">
                            <h4>Subtopics</h4>

                            <ul className="subject-subtopic-list">
                              {subtopics.map((subtopic, subtopicIndex) => (
                                <li key={subtopic._id || subtopicIndex}>
                                  <span>•</span>
                                  {getItemText(subtopic)}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {outcomes.length > 0 && (
                          <div className="subject-detail-section">
                            <h4>Learning Outcomes</h4>

                            <ul className="subject-outcome-list">
                              {outcomes.map((outcome, outcomeIndex) => (
                                <li key={outcome._id || outcomeIndex}>
                                  <span>✓</span>
                                  {getItemText(outcome)}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* PUBLISHED LEARNING MATERIALS */}

                        <div className="topic-materials">
                          <div className="topic-materials-heading">
                            <div>
                              <h4>📚 Learning Materials</h4>

                              <p>
                                Study notes and learning resources for this
                                topic.
                              </p>
                            </div>
                          </div>

                          {isMaterialsLoading ? (
                            <div className="topic-materials-status">
                              <span className="subjects-loader"></span>
                              Loading learning materials...
                            </div>
                          ) : materialsError ? (
                            <div className="topic-materials-error">
                              <p>{materialsError}</p>

                              <button
                                type="button"
                                onClick={() => {
                                  setTopicMaterials((previous) => {
                                    const updated = { ...previous };
                                    delete updated[topicId];
                                    return updated;
                                  });

                                  loadTopicMaterials(topicId);
                                }}
                              >
                                Try Again
                              </button>
                            </div>
                          ) : materials.length > 0 ? (
                            <div className="topic-materials-list">
                              {materials.map((material) => (
                                <div
                                  className="topic-material-card"
                                  key={material._id}
                                >
                                  <div className="topic-material-icon">📖</div>

                                  <div className="topic-material-info">
                                    <strong>{material.title}</strong>

                                    {material.summary && (
                                      <p>{material.summary}</p>
                                    )}

                                    <span>Published learning material</span>
                                  </div>

                                  <button
                                    type="button"
                                    className="topic-material-open"
                                    onClick={() =>
                                      openMaterial(material._id, materials)
                                    }
                                  >
                                    Read Material
                                    <span aria-hidden="true">→</span>
                                  </button>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="topic-materials-empty">
                              No published learning materials are available for
                              this topic yet.
                            </p>
                          )}
                        </div>

                        {subtopics.length === 0 && outcomes.length === 0 && (
                          <p className="subject-topic-empty">
                            Detailed learning content for this topic has not
                            been added yet.
                          </p>
                        )}
                      </div>
                    </details>
                  );
                })}
              </div>
            ) : (
              <div className="subjects-empty">
                <span>📚</span>

                <h3>Topics coming soon</h3>

                <p>
                  Topics for this subject have not been added to the curriculum
                  yet.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    );
  };

  // ========================================
  // MAIN COMPONENT
  // ========================================

  return (
    <div className="subjects">
      <section className="subjects-hero">
        <div className="subjects-hero-content">
          <span className="subjects-eyebrow">
            <span className="eyebrow-dot"></span>
            YOUR ACADEMIC JOURNEY
          </span>

          <h1>
            Master Your
            <br />
            <span>CS Subjects.</span>
          </h1>

          <p>
            Explore your Computer Science curriculum, understand every topic,
            and build the knowledge you need for your national exit examination.
          </p>

          <div className="subjects-hero-footer">
            <div className="hero-subject-count">
              <strong>{totalSubjects.toString().padStart(2, "0")}</strong>
              <span>CURRICULUM SUBJECTS</span>
            </div>

            <div className="hero-divider"></div>

            <div className="hero-subject-count">
              <strong>{curriculum.length.toString().padStart(2, "0")}</strong>
              <span>MAJOR THEMES</span>
            </div>
          </div>
        </div>

        <div className="subjects-hero-art" aria-hidden="true">
          <div className="orbit orbit-one"></div>
          <div className="orbit orbit-two"></div>

          <div className="hero-book">
            <span>CS</span>
            <div className="book-line"></div>
            <div className="book-line"></div>
            <div className="book-line short"></div>
            <div className="book-cap">✦</div>
          </div>

          <div className="floating-subject subject-float-one">⌘</div>
          <div className="floating-subject subject-float-two">101</div>
          <div className="floating-subject subject-float-three">{"{ }"}</div>
        </div>
      </section>

      {loading ? (
        <div className="subjects-status">
          <div className="subjects-loader"></div>
          <h3>Loading your curriculum...</h3>
          <p>Getting your subjects and topics from the database.</p>
        </div>
      ) : error ? (
        <div className="subjects-status subjects-status-error">
          <span>!</span>
          <h3>Unable to Load Subjects</h3>
          <p>{error}</p>

          <button type="button" onClick={() => window.location.reload()}>
            Reload Page
          </button>
        </div>
      ) : selectedSubject ? (
        renderSubjectDetails()
      ) : (
        renderSubjectLibrary()
      )}

      {!loading && !error && !selectedSubject && (
        <div className="subjects-footer">
          <div className="subjects-footer-icon">✦</div>

          <div>
            <strong>Your success starts with understanding.</strong>

            <p>
              Explore each subject, review its topics, and use your learning
              outcomes to guide your exit exam preparation.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default Subjects;
