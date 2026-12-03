import { useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { verifyEmail } from "../services/api";
import "./VerifyEmail.css";

function VerifyEmail() {
  const { token } = useParams();
  const verificationStarted = useRef(false);

  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState(
    "Please wait while we verify your email address...",
  );

  useEffect(() => {
    if (verificationStarted.current) return;

    verificationStarted.current = true;

    const verify = async () => {
      try {
        const response = await verifyEmail(token);
        setStatus("success");
        setMessage(response.message);
      } catch (error) {
        setStatus("error");
        setMessage(error.message || "Email verification failed.");
      }
    };

    verify();
  }, [token]);

  return (
    <div className="verify-email-page">
      <div className="verify-email-card">
        <img
          src="/CSexitprep.png"
          alt="CS ExitPrep"
          className="verify-email-logo"
        />

        <h1>CS ExitPrep</h1>

        {status === "loading" && (
          <div className="verification-icon loading-icon">...</div>
        )}

        {status === "success" && (
          <div className="verification-icon success-icon">✓</div>
        )}

        {status === "error" && (
          <div className="verification-icon error-icon">!</div>
        )}

        <h2>
          {status === "loading"
            ? "Verifying Your Email"
            : status === "success"
              ? "Email Verified!"
              : "Verification Failed"}
        </h2>

        <p>{message}</p>

        {status === "success" && (
          <Link to="/" className="verify-email-button">
            Continue to Sign In
          </Link>
        )}

        {status === "error" && (
          <Link to="/" className="verify-email-button">
            Return to Sign In
          </Link>
        )}
      </div>
    </div>
  );
}

export default VerifyEmail;
