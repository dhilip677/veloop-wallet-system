
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../services/api";
import "./Feedback.css";

function Feedback() {
  const navigate = useNavigate();

  const [rating, setRating] = useState(0);
  const [comments, setComments] = useState("");
  const [hoverRating, setHoverRating] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const finishLogout = () => {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    navigate("/welcome", { replace: true });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!rating) {
      setError("Please select a star rating.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await apiRequest("/feedback", {
        method: "POST",
        body: JSON.stringify({
          rating,
          comments: comments.trim(),
        }),
      });

      setSubmitted(true);

      setTimeout(() => {
        finishLogout();
      }, 2500);
    } catch (err) {
      setError(err.message || "Unable to submit feedback.");
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <main className="feedback-page">
        <section className="feedback-card feedback-success">
          <div className="feedback-success-icon">✓</div>
          <h1>Thank You!</h1>
          <p>Your feedback has been submitted successfully.</p>
          <p className="feedback-redirect">
            Redirecting you to the Welcome Page...
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="feedback-page">
      <section className="feedback-card">
        <div className="feedback-brand">
          VELoop<span>.</span>
        </div>

        <div className="feedback-icon">✦</div>

        <h1>Before You Go!</h1>

        <p className="feedback-description">
          We would love to hear about your experience with VELoop Wallet.
          Your feedback helps us improve.
        </p>

        <form onSubmit={handleSubmit}>
          <label className="feedback-label">
            How was your experience?
          </label>

          <div
            className="feedback-stars"
            role="group"
            aria-label="Rate your experience from 1 to 5 stars"
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                className={`feedback-star ${
                  star <= (hoverRating || rating) ? "selected" : ""
                }`}
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                aria-label={`${star} star${star > 1 ? "s" : ""}`}
                aria-pressed={rating === star}
              >
                ★
              </button>
            ))}
          </div>

          <p className="feedback-rating-text">
            {rating === 0
              ? "Select your rating"
              : ["", "Poor", "Fair", "Good", "Very Good", "Excellent"][rating]}
          </p>

          <label
            className="feedback-label"
            htmlFor="feedback-comments"
          >
            Additional Comments <span>(Optional)</span>
          </label>

          <textarea
            id="feedback-comments"
            className="feedback-textarea"
            value={comments}
            onChange={(event) => setComments(event.target.value)}
            placeholder="Tell us what you liked or what we can improve..."
            maxLength={1000}
            rows={4}
          />

          <div className="feedback-character-count">
            {comments.length}/1000
          </div>

          {error && (
            <p className="feedback-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="feedback-submit"
            disabled={loading || rating === 0}
          >
            {loading ? "Submitting..." : "Submit Feedback"}
          </button>
        </form>

        <button
          type="button"
          className="feedback-skip"
          onClick={finishLogout}
          disabled={loading}
        >
          Skip &amp; Logout
        </button>
      </section>
    </main>
  );
}

export default Feedback;
