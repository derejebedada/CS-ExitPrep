
import "./SessionLoader.css";

function SessionLoader() {
  return (
    <main className="session-loader">
      <div className="session-loader-glow session-glow-one"></div>
      <div className="session-loader-glow session-glow-two"></div>

      <section className="session-loader-content">
        <div className="session-logo-wrapper">
          <div className="session-logo-ring"></div>
          <img
            src="/CSexitprep.png"
            alt="CS ExitPrep"
            className="session-loader-logo"
          />
        </div>

        <h1>
          CS <span>ExitPrep</span>
        </h1>

        <p className="session-loader-title">
          Preparing Your Learning Experience
        </p>

        <p className="session-loader-description">
          Securely connecting you to your learning dashboard...
        </p>

        <div className="session-loading-track">
          <div className="session-loading-progress"></div>
        </div>

        <span className="session-loader-status">
          PLEASE WAIT
        </span>
      </section>

      <footer className="session-loader-footer">
        LEARN WITH PURPOSE. PREPARE WITH CONFIDENCE.
      </footer>
    </main>
  );
}

export default SessionLoader;
