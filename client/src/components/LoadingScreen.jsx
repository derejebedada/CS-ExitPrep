
import "./LoadingScreen.css";

function LoadingScreen({
  title = "Loading your experience...",
  message = "Preparing everything for you.",
  label = "CS EXITPREP • STUDENT PORTAL",
}) {
  return (
    <main className="shared-loading-screen" role="status" aria-live="polite">
      <div className="shared-loading-glow shared-glow-one" />
      <div className="shared-loading-glow shared-glow-two" />

      <div className="shared-loading-content">
        {/* Brand logo */}
        <div className="shared-loading-logo-wrapper">
          <div className="shared-loading-ring" />
          <div className="shared-loading-ring-inner" />

          <img
            src="/CSexitprep.png"
            alt="CS ExitPrep"
            className="shared-loading-logo"
          />
        </div>

        {/* Brand identity */}
        <div className="shared-loading-brand">{label}</div>

        {/* Loading message */}
        <h2 className="shared-loading-title">{title}</h2>

        <p className="shared-loading-message">{message}</p>

        {/* Animated progress indicator */}
        <div
          className="shared-loading-progress"
          aria-hidden="true"
        >
          <div className="shared-loading-progress-fill" />
        </div>

        {/* Status */}
        <div className="shared-loading-status">
          <span className="shared-loading-status-dot" />
          PLEASE WAIT
        </div>
      </div>

      <footer className="shared-loading-footer">
        <span>CS ExitPrep</span>
        <span>Learn with purpose. Prepare with confidence.</span>
      </footer>
    </main>
  );
}

export default LoadingScreen;
