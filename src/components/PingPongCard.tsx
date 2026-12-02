import { useForm, ValidationError } from "@formspree/react";

// Submissions are emailed to Tejas through Formspree.
const FORM_ID = "xredrrdz";

export default function PingPongCard() {
  const [state, handleSubmit] = useForm(FORM_ID);

  return (
    <section className="card pingpong" aria-labelledby="pp-title">
      <div className="pingpong__intro">
        <p className="eyebrow">Open challenge</p>
        <h2 id="pp-title">Think you can take me at ping pong?</h2>
        <p className="muted">Pick a time and a place and I'll confirm by email.</p>
        <div className="ball" aria-hidden="true"><span className="ball__dot" /><span className="ball__shadow" /></div>
      </div>
      {state.succeeded ? (
        <div className="pingpong__done" role="status">
          <h3>Challenge accepted!</h3>
          <p className="muted">I'll reach out to confirm. Get your paddle ready.</p>
        </div>
      ) : (
        <form className="form" onSubmit={handleSubmit}>
          <label htmlFor="pp-name">Your name</label>
          <input id="pp-name" name="name" required autoComplete="name" />
          <ValidationError field="name" errors={state.errors} />

          <label htmlFor="pp-when">When</label>
          <input id="pp-when" name="when" placeholder="e.g. Saturday afternoons" required />

          <label htmlFor="pp-where">Where</label>
          <input id="pp-where" name="where" placeholder="e.g. Crystal City Sports Pub" required />

          <label htmlFor="pp-email">Your email</label>
          <input id="pp-email" name="email" type="email" required autoComplete="email" placeholder="you@email.com" />
          <ValidationError field="email" errors={state.errors} />

          {/* Honeypot: real visitors never see or fill this */}
          <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" className="hp" aria-hidden="true" />

          <button className="btn" type="submit" disabled={state.submitting}>
            {state.submitting ? "Sending…" : "Send challenge"}
          </button>
        </form>
      )}
    </section>
  );
}
