import type { ReactNode } from "react";
import { education, jobs, profile, projects, skills } from "../data/resume";
import { useTitle } from "../useTitle";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rsection">
      <h2 className="rsection__title">{title}</h2>
      <div className="rsection__body">{children}</div>
    </section>
  );
}

function Item(props: { heading: string; sub: string; period: string; bullets?: string[]; extra?: string }) {
  return (
    <article className="card ritem">
      <div className="ritem__head">
        <div>
          <h3>{props.heading}</h3>
          <p className="muted">{props.sub}</p>
        </div>
        <p className="ritem__period">{props.period}</p>
      </div>
      {props.bullets && <ul>{props.bullets.map((b) => <li key={b}>{b}</li>)}</ul>}
      {props.extra && <p className="muted">{props.extra}</p>}
    </article>
  );
}

export default function ResumePage() {
  useTitle("Resume");
  return (
    <main className="wrap page page--narrow">
      <header className="resume-head">
        <div>
          <h1>{profile.name}</h1>
          <p className="muted">{profile.location}</p>
          <p className="resume-head__links">
            <a href={`mailto:${profile.email}`}>{profile.email}</a>
            <a href={profile.github} target="_blank" rel="noopener noreferrer">github.com/tlokeshrao</a>
          </p>
        </div>
        <button type="button" className="btn btn--ghost no-print" onClick={() => window.print()}>
          Print or save as PDF
        </button>
      </header>

      <Section title="Experience">
        {jobs.map((j) => (
          <Item key={j.title + j.period} heading={j.title} sub={j.location ? `${j.company} · ${j.location}` : j.company} period={j.period} bullets={j.bullets} />
        ))}
      </Section>
      <Section title="Projects">
        {projects.map((p) => <Item key={p.name} heading={p.name} sub={p.stack} period={p.period} bullets={p.bullets} />)}
      </Section>
      <Section title="Education">
        {education.map((e) => <Item key={e.degree} heading={e.degree} sub={e.school} period={e.period} bullets={e.bullets} />)}
      </Section>
      <Section title="Skills">
        <div className="skills">
          {skills.map((s) => (
            <div className="card" key={s.label}>
              <h3>{s.label}</h3>
              <p className="chips">{s.items.map((i) => <span className="chip" key={i}>{i}</span>)}</p>
            </div>
          ))}
        </div>
      </Section>
    </main>
  );
}
