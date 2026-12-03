import { useEffect, useState } from "react";
import { getPublishedQuestions, submitQuestionAnswer } from "../services/api";
import "./Practice.css";

// Questions will be loaded from the backend

function Practice() {
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState("");
  const [showResult, setShowResult] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [completedQuestions, setCompletedQuestions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Store feedback returned by the backend
  const [isCorrect, setIsCorrect] = useState(false);
  const [correctAnswer, setCorrectAnswer] = useState(null);
  const [explanation, setExplanation] = useState("");

  // Load published questions when the Practice page opens
  useEffect(() => {
    const loadQuestions = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getPublishedQuestions();

        setQuestions(response.questions || []);
      } catch (error) {
        setError(error.message || "Failed to load practice questions.");
      } finally {
        setLoading(false);
      }
    };

    loadQuestions();
  }, []);

  // Show loading state
  if (loading) {
    return (
      <section className="practice-page">
        <h2>Loading practice questions...</h2>
        <p>Please wait while we load your questions.</p>
      </section>
    );
  }

  // Show error state
  if (error) {
    return (
      <section className="practice-page">
        <h2>Unable to load questions</h2>
        <p>{error}</p>
        <button type="button" onClick={() => window.location.reload()}>
          Try Again
        </button>
      </section>
    );
  }

  // Show empty state
  if (questions.length === 0) {
    return (
      <section className="practice-page">
        <h2>No practice questions available</h2>
        <p>Published questions will appear here when they are available.</p>
      </section>
    );
  }
  // Show completion screen after the final question
  if (isFinished) {
    return (
      <section className="practice-page">
        <div className="practice-workspace">
          <div className="practice-question-content">
            <h1>Practice Session Completed!</h1>

            <p>
              Great work! You have reached the end of this practice session.
            </p>

            <h2>
              Completed Questions: {completedQuestions.length} /{" "}
              {questions.length}
            </h2>

            <button
              type="button"
              className="next-question"
              onClick={() => {
                setCurrentIndex(0);
                setSelectedAnswer("");
                setShowResult(false);
                setIsFinished(false);
                setCompletedQuestions([]);
                setIsCorrect(false);
                setCorrectAnswer(null);
                setExplanation("");
                setError("");
              }}
            >
              Start Again
              <span>→</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  const question = questions[currentIndex];
  // Get the current question's options
  const options = question.options || [];

  // Get the question text from the backend
  const questionText = question.questionText;
  const progress = (completedQuestions.length / questions.length) * 100;

  async function checkAnswer() {
    if (!selectedAnswer || showResult || isSubmitting) return;

    try {
      setIsSubmitting(true);
      setError("");

      // Find the selected option's position (0–3)
      const answerIndex = options.indexOf(selectedAnswer);

      // Submit the answer to the backend
      const response = await submitQuestionAnswer(question._id, answerIndex);

      // Store feedback from the backend
      setIsCorrect(response.isCorrect);
      setCorrectAnswer(response.correctAnswer);
      setExplanation(response.explanation || "");

      // Mark this question as completed
      if (!completedQuestions.includes(question._id)) {
        setCompletedQuestions((previous) => [...previous, question._id]);
      }

      // Show the result
      setShowResult(true);
    } catch (error) {
      setError(error.message || "Failed to submit your answer.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function nextQuestion() {
    if (currentIndex === questions.length - 1) {
      setIsFinished(true);
      return;
    }

    setCurrentIndex((previous) => previous + 1);
    setSelectedAnswer("");
    setShowResult(false);
    setIsCorrect(false);
    setCorrectAnswer(null);
    setExplanation("");
  }

  function retryQuestion() {
    setSelectedAnswer("");
    setShowResult(false);
  }

  return (
    <section className="practice-page">
      {/* PAGE HEADER */}
      <div className="practice-heading">
        <div>
          <span className="practice-eyebrow">YOUR LEARNING WORKSPACE</span>
          <h1>Practice & Improve</h1>
          <p>
            Challenge yourself, understand your mistakes, and strengthen your
            Computer Science knowledge.
          </p>
        </div>

        <div className="practice-session-badge">
          <span className="practice-session-dot" />
          PRACTICE MODE
        </div>
      </div>

      {/* PROGRESS OVERVIEW */}
      <div className="practice-overview">
        <div className="practice-overview-item">
          <span className="practice-overview-icon">▤</span>
          <div>
            <span>TOTAL QUESTIONS</span>
            <strong>{questions.length}</strong>
          </div>
        </div>

        <div className="practice-overview-item">
          <span className="practice-overview-icon green">✓</span>
          <div>
            <span>COMPLETED</span>
            <strong>{completedQuestions.length}</strong>
          </div>
        </div>

        <div className="practice-overview-item">
          <span className="practice-overview-icon purple">%</span>
          <div>
            <span>PROGRESS</span>
            <strong>{Math.round(progress)}%</strong>
          </div>
        </div>
      </div>

      {/* MAIN PRACTICE WORKSPACE */}
      <div className="practice-workspace">
        {/* WORKSPACE HEADER */}
        <div className="practice-workspace-header">
          <div>
            <span className="practice-section-label">QUESTION SESSION</span>
            <h2>Test your knowledge</h2>
          </div>

          <span className="practice-question-counter">
            QUESTION {currentIndex + 1} OF {questions.length}
          </span>
        </div>

        {/* PROGRESS BAR */}
        <div className="practice-progress-section">
          <div className="practice-progress-track">
            <div
              className="practice-progress-fill"
              style={{ width: `${progress}%` }}
            />
          </div>

          <span>{Math.round(progress)}% completed</span>
        </div>

        {/* QUESTION CONTENT */}
        <div className="practice-question-content">
          <div className="practice-question-meta">
            <span className="practice-subject-badge">{question.subject}</span>

            <span
              className={`practice-difficulty ${question.difficulty.toLowerCase()}`}
            >
              {question.difficulty}
            </span>

            <span className="practice-topic-badge">{question.topic}</span>
          </div>

          <div className="practice-question-title">
            <span className="practice-question-label">
              QUESTION {String(currentIndex + 1).padStart(2, "0")}
            </span>

            <h2>{questionText}</h2>

            <p>Select the correct answer from the options below.</p>
          </div>

          {/* ANSWER OPTIONS */}
          <div className="answer-options">
            {options.map((option, index) => {
              const isSelected = selectedAnswer === option;

              const isCorrectOption = showResult && index === correctAnswer;

              let optionClass = "";

              if (isSelected) optionClass = "selected";

              if (isCorrectOption) {
                optionClass = "correct";
              } else if (showResult && isSelected && !isCorrect) {
                optionClass = "incorrect";
              }

              return (
                <button
                  type="button"
                  key={index}
                  className={`practice-option ${optionClass}`}
                  onClick={() => {
                    if (!showResult) {
                      setSelectedAnswer(option);
                    }
                  }}
                  disabled={showResult}
                >
                  <span className="option-letter">
                    {String.fromCharCode(65 + index)}
                  </span>

                  <span className="option-text">{option}</span>

                  <span className="option-indicator">
                    {isCorrectOption ? "✓" : isSelected ? "●" : ""}
                  </span>
                </button>
              );
            })}
          </div>

          {/* FEEDBACK */}
          {showResult && (
            <div
              className={`practice-feedback ${isCorrect ? "feedback-correct" : "feedback-incorrect"}`}
            >
              <div className="feedback-heading">
                <span className="feedback-icon">{isCorrect ? "✓" : "!"}</span>

                <div>
                  <strong>
                    {isCorrect
                      ? "Excellent! Correct answer."
                      : "Not quite. Keep learning!"}
                  </strong>

                  <p>
                    {isCorrect
                      ? "You selected the correct answer."
                      : `The correct answer is ${options[correctAnswer]}.`}
                  </p>
                </div>
              </div>

              <div className="feedback-explanation">
                <strong>Explanation</strong>
                <p>
                  {explanation ||
                    "No explanation is available for this question."}
                </p>
              </div>
            </div>
          )}

          {/* ACTION BUTTONS */}
          <div className="practice-actions">
            {!showResult ? (
              <button
                type="button"
                className="check-answer"
                onClick={checkAnswer}
                disabled={!selectedAnswer || isSubmitting}
              >
                {isSubmitting ? "Submitting..." : "Check Answer"}
                <span>{isSubmitting ? "..." : "→"}</span>
              </button>
            ) : (
              <div className="practice-result-actions">
                <button
                  type="button"
                  className="practice-retry"
                  onClick={retryQuestion}
                >
                  Try Again
                </button>

                <button
                  type="button"
                  className="next-question"
                  onClick={nextQuestion}
                >
                  Next Question
                  <span>→</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* LEARNING TIP */}
      <div className="practice-tip">
        <span className="practice-tip-icon">✦</span>

        <div>
          <strong>Learning tip</strong>
          <p>
            Don't just memorize the correct answer. Understand why it is correct
            so you can solve similar questions in your exit exam.
          </p>
        </div>
      </div>
    </section>
  );
}

export default Practice;
