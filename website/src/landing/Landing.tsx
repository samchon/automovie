import Link from "next/link";
import { Fragment, type ReactElement } from "react";

import { CopyCommand } from "../components/landing/CopyCommand";
import { Reveal } from "../components/landing/Reveal";
import { SceneGraph } from "../components/landing/SceneGraph";
import { ScriptPage } from "../components/landing/ScriptPage";
import type { ILandingFilm } from "./ILandingFilm";
import { LANDING_FILM } from "./LANDING_FILM";

/**
 * The landing page. It follows one scene from the decisions it rests on to the
 * hint it delivers: the screenplay, the chain of documents and code, the scene
 * graph and how to start.
 *
 * @returns The page.
 */
export function Landing(): ReactElement {
  return (
    <main className="am-landing">
      {/* Hero */}
      <section className="am-hero" aria-labelledby="am-hero-title">
        <div className="am-hero-copy">
          <h1 id="am-hero-title">
            A 3D film production tool
            <br />
            <em>for coding agents.</em>
          </h1>
          <div className="am-hero-side">
            <p className="am-hero-lede">
              Tell your coding agent the story you want. It writes the
              screenplay with you, stages it in 3D and renders it, then keeps
              the render as the film or hands it to a video diffusion model.
            </p>
            <div className="am-hero-actions">
              <Link className="am-button am-button-primary" href="/docs/">
                Read the docs
              </Link>
            </div>
            <CopyCommand command="npx automovie create my-film" />
          </div>
        </div>
        <ScriptPage film={LANDING_FILM} />
      </section>

      {/* Why */}
      <section className="am-why" aria-labelledby="am-why-title">
        <Reveal className="am-why-inner">
          <h2 id="am-why-title" className="am-section-title">
            A prompt alone leaves the motion
            <br />to the video model.
          </h2>
          <div className="am-why-columns">
            <p>
              A prompt can describe a fight. It cannot put a fist on a jaw at
              4.2 seconds, keep both feet on the floor through the turn, or make
              the next take match this one.
            </p>
            <p>
              AutoMovie gives the model who is where, what they do, what they
              touch and when. It renders a hint video and the control channels
              the model takes (pose, depth, normal, outline and mask) from one
              performance, aligned frame for frame.
            </p>
          </div>
        </Reveal>
      </section>

      {/* Pipeline */}
      <section className="am-chain" aria-labelledby="am-chain-title">
        <header className="am-chain-head">
          <h2 id="am-chain-title" className="am-section-title">
            From a brief
            <br />
            to a moving scene.
          </h2>
          <p>
            A short starts with a brief. A series starts with settings, treatments
            and scripts. Both lead to a screenplay whose beats become actions.{" "}
            <Link
              className="am-text-link"
              href="/docs/screenplay/writing/"
            >
              How the agent writes
            </Link>
          </p>
        </header>
        <ol className="am-chain-steps">
          <Reveal as="li" className="am-chain-step">
            <div className="am-chain-text">
              <span className="am-chain-number">1</span>
              <h3>Decide</h3>
              <p>
                The brief gives each character, place and recurring prop a
                record. For this scene it sets the boundaries of the ring and
                describes each fighter&apos;s stance and temper.
              </p>
            </div>
            <div className="am-chain-panel">
              <p className="am-panel-file">{LANDING_FILM.brief.file}</p>
              <pre className="am-doc">{LANDING_FILM.brief.text.join("\n")}</pre>
            </div>
          </Reveal>
          <Reveal as="li" className="am-chain-step">
            <div className="am-chain-text">
              <span className="am-chain-number">2</span>
              <h3>Write</h3>
              <p>
                One file per scene, one heading per beat, and each beat records
                who is in it, what they intend, what comes of it and where the
                camera stands.
              </p>
            </div>
            <div className="am-chain-panel">
              <p className="am-panel-file">{LANDING_FILM.file}</p>
              <pre className="am-doc am-doc-script">
                {LANDING_FILM.record.join("\n")}
              </pre>
            </div>
          </Reveal>
          <Reveal as="li" className="am-chain-step">
            <div className="am-chain-text">
              <span className="am-chain-number">3</span>
              <h3>Program</h3>
              <p>
                The agent turns the beats into typed actions. If the performer
                cannot reach a target, the engine explains why and suggests a fix.
              </p>
            </div>
            <div className="am-chain-panel">
              {LANDING_FILM.modules.map(
                ({ file, beats }: ILandingFilm["modules"][number]): ReactElement => (
                  <Fragment key={file}>
                    <p className="am-panel-file">{file}</p>
                    <pre className="am-doc">
                      {beats.map((anchor: string): string => `plays #${anchor}`).join("\n")}
                    </pre>
                  </Fragment>
                ),
              )}
            </div>
          </Reveal>
          <Reveal as="li" className="am-chain-step">
            <div className="am-chain-text">
              <span className="am-chain-number">4</span>
              <h3>Render</h3>
              <p>
                The engine computes each frame from the code and a seed. A
                defect is found on a still, fixed in the module that caused it
                and recomputed at the same second.
              </p>
            </div>
            <div className="am-chain-panel am-chain-panel-hint">
              <ul className="am-channels" aria-label="What a hint delivers">
                {[
                  "hint video",
                  "pose",
                  "depth",
                  "normal",
                  "outline",
                  "mask",
                ].map(
                  (c: string): ReactElement => (
                    <li key={c}>{c}</li>
                  ),
                )}
              </ul>
            </div>
          </Reveal>
        </ol>
      </section>

      {/* Scene graph */}
      <section className="am-room" aria-labelledby="am-room-title">
        <div className="am-room-inner">
          <header className="am-room-head">
            <h2 id="am-room-title" className="am-section-title">
              Where does each beat play?
            </h2>
            <p>
              Follow a detail from the brief to the beat it shapes and the code
              that plays it. Remove the final beat from the second module to
              see where the scene loses its ending.
            </p>
          </header>
          <SceneGraph film={LANDING_FILM} />
          <ul className="am-room-facts">
            <li>
              <h3>Separate reviewers</h3>
              <p>
                A fresh reviewer reads the screenplay before opening the brief
                or the writer&apos;s notes.
              </p>
            </li>
            <li>
              <h3>Reviews expire</h3>
              <p>
                A review is tied to the text it read; edit a beat and its review
                is stale until it is read again.
              </p>
            </li>
            <li>
              <h3>Acceptance</h3>
              <p>
                The acceptance record names who examined the frames and who
                watched the film at normal speed.
              </p>
            </li>
          </ul>
          <Link
            className="am-button am-button-light"
            href="/docs/screenplay/review/"
          >
            How review works
          </Link>
        </div>
      </section>

      {/* Library */}
      <section className="am-library" aria-labelledby="am-library-title">
        <header className="am-library-head">
          <h2 id="am-library-title" className="am-section-title">
            Every action is a typed call.
          </h2>
          <p>
            The engine solves the primitives: a hand reaching its target, a foot
            planted, a grip closed, the balance kept, an instant timed to
            another body. An action is a typed call over them, and one begins
            at a moment of another. What the library lacks, a production adds as
            an action of its own. The{" "}
            <Link className="am-text-link" href="/archetypes/">
              archetypes
            </Link>{" "}
            are the coarse seeded objects whose contacts an action reads.
          </p>
        </header>
      </section>

      {/* Coarse models, detailed motion */}
      <section className="am-motion" aria-labelledby="am-motion-title">
        <h2 id="am-motion-title" className="am-section-title">
          Simple figures,
          <br />
          exact motion.
        </h2>
        <div className="am-motion-copy">
          <p>
            People are block figures and sets are coarse models until the
            motion is accepted. A video model or detailed 3D supplies the
            surfaces later. A fist meets the struck region, each foot lands on
            the floor at its step, both hands close on a grip, all scaled to
            the body that performs it.
          </p>
          <p>
            One composition plays the same way every time. A seed changes the
            detail of a performance, such as where each step falls, but not
            what happens. A different body performs the same code.
          </p>
          <Link className="am-text-link" href="/docs/film/staging/">
            Staging in 3D
          </Link>
        </div>
      </section>

      {/* Start */}
      <section className="am-start" aria-labelledby="am-start-title">
        <h2 id="am-start-title" className="am-section-title">
          Start a production.
        </h2>
        <ol className="am-start-steps">
          <li>
            <p>Create it and install.</p>
            <CopyCommand command="npx automovie create my-film" />
            <CopyCommand command="cd my-film && pnpm install" />
          </li>
          <li>
            <p>
              Open it in a coding agent that reads AGENTS.md and say what to
              make.
            </p>
            <blockquote className="am-prompt">
              Write a three-minute short about two sparring partners whose
              friendly round stops being friendly. Deliver the motion hint.
            </blockquote>
          </li>
          <li>
            <p>
              The agent asks which decisions you keep, records them in
              PROJECT.md, writes the screenplay, stages the scenes and hands
              you the film with what it verified.
            </p>
            <div className="am-hero-actions">
              <Link className="am-button am-button-primary" href="/docs/setup/">
                Setup
              </Link>
              <Link className="am-button" href="/docs/first-film/">
                Your first film
              </Link>
            </div>
          </li>
        </ol>
      </section>
    </main>
  );
}
