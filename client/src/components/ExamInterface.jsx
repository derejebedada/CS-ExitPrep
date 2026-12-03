import { useState, useEffect, useRef } from "react";
import "./ExamInterface.css";

function ExamInterface({ exam, questions, sessionId, expiresAt, onSubmit }) {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const hasSubmitted = useRef(false);
  const isSubmittingRef = useRef(false);
  const autoSubmitAttempted = useRef(false);
  const submitExamRef = useRef(null);
  const [timeLeft, setTimeLeft] = useState(() =>
    Math.max(
      0,
      Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000),
    ),
  );

  useEffect(() => {
    const updateTimer = () => {
      const remaining = Math.max(
        0,
        Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000),
      );

      setTimeLeft(remaining);

      // Automatically submit when the timer reaches zero
      if (remaining <= 0 && !autoSubmitAttempted.current) {
        autoSubmitAttempted.current = true;
        submitExamRef.current?.();
      }
    };

    updateTimer();

    const timer = setInterval(updateTimer, 1000);

    return () => clearInterval(timer);
  }, [expiresAt]);

  // Get the currently displayed question
  const question = questions[currentQuestion];

  const answeredCount = Object.keys(answers).length;

  if (!question) {
    return <p>No examination questions available.</p>;
  }

  function selectAnswer(answerIndex) {
    setAnswers((previous) => ({
      ...previous,
      [question._id]: answerIndex,
    }));

    setSubmitError("");
  }
  function formatTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    return [hours, minutes, remainingSeconds]
      .map((value) => String(value).padStart(2, "0"))
      .join(":");
  }

  async function submitExam() {
    // Prevent duplicate submissions
    if (hasSubmitted.current || isSubmittingRef.current) {
      return;
    }

    hasSubmitted.current = true;
    isSubmittingRef.current = true;

    setIsSubmitting(true);
    setSubmitError("");

    try {
      const success = await onSubmit({
        sessionId,
        answers: questions.map((item) => {
          const displayedAnswer = answersRef.current[item._id];

          return {
            questionId: item._id,

            selectedAnswer:
              displayedAnswer === undefined
                ? null
                : (item.optionOrder?.[displayedAnswer] ?? displayedAnswer),
          };
        }),
      });

      if (success === false) {
        hasSubmitted.current = false;
        isSubmittingRef.current = false;

        setIsSubmitting(false);
        setSubmitError("Unable to submit your examination. Please try again.");
      }
    } catch (error) {
      hasSubmitted.current = false;
      isSubmittingRef.current = false;

      setIsSubmitting(false);

      setSubmitError(
        error.response?.data?.message ||
          "Unable to submit your examination. Please try again.",
      );
    }
  }
  submitExamRef.current = submitExam;

  return (
    <section className="exam-interface">
      <header className="exam-interface-header">
        <div>
          <span>CS EXITPREP</span>
          <h2>{exam.title}</h2>
          <p>Examination in progress</p>
        </div>

        <div className={`exam-timer ${timeLeft <= 300 ? "warning" : ""}`}>
          <span>TIME REMAINING</span>
          <strong>{formatTime(timeLeft)}</strong>
        </div>
      </header>

      <div className="exam-progress-card">
        <div>
          <span>EXAM PROGRESS</span>
          <strong>
            Question {currentQuestion + 1} of {questions.length}
          </strong>
        </div>

        <div>
          <span>
            Answered: {answeredCount} / {questions.length}
          </span>
        </div>

        <div className="exam-progress-track">
          <div
            style={{
              width: `${((currentQuestion + 1) / questions.length) * 100}%`,
            }}
          />
        </div>
      </div>

      <main className="exam-question-card">
        <div className="exam-question-top">
          <span>QUESTION {currentQuestion + 1}</span>
          <span>{question.difficulty || "General"}</span>
        </div>

        <h2>{question.questionText}</h2>

        <div className="exam-options">
          {question.options.map((option, index) => (
            <button
              key={index}
              type="button"
              className={`exam-option ${
                answers[question._id] === index ? "selected" : ""
              }`}
              onClick={() => selectAnswer(index)}
            >
              <span>{String.fromCharCode(65 + index)}</span>
              <strong>{option}</strong>
            </button>
          ))}
        </div>

        {submitError && <p className="exam-error">{submitError}</p>}

        <div className="exam-navigation">
          <button
            type="button"
            onClick={() => setCurrentQuestion((previous) => previous - 1)}
            disabled={currentQuestion === 0}
          >
            ← Previous
          </button>

          {currentQuestion < questions.length - 1 && (
            <button
              type="button"
              onClick={() => setCurrentQuestion((previous) => previous + 1)}
            >
              Next Question →
            </button>
          )}

          <button type="button" onClick={submitExam} disabled={isSubmitting}>
            {isSubmitting ? "Submitting..." : "Submit Examination"}
          </button>
        </div>
      </main>
    </section>
  );
}

export default ExamInterface;
