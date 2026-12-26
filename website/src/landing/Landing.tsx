import type { IAutoMovieHumanParameters } from "@automovie/interface";
import Link from "next/link";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { Fragment, type ReactElement } from "react";

import { CopyCommand } from "../components/landing/CopyCommand";
import { Reveal } from "../components/landing/Reveal";
import { SceneGraph } from "../components/landing/SceneGraph";
import { ScriptPage } from "../components/landing/ScriptPage";
import type { ILandingFilm } from "./ILandingFilm";
import { LANDING_FILM } from "./LANDING_FILM";

interface IPerformer {
  name: string;
  parameters: IAutoMovieHumanParameters;
}

/**
 * The landing page. It follows one scene from the decisions it rests on to the
 * hint it delivers: the screenplay, the chain of documents and code, the scene
 * graph and how to start.
 *
 * @returns The page.
 */
export function Landing(): ReactElement {
  // Read the two examples at export time. Only their names and heights reach the page.
  const [ren, tomas]: [IPerformer, IPerformer] = JSON.parse(
    execFileSync(
      process.execPath,
      [
        "--disable-warning=MODULE_TYPELESS_PACKAGE_JSON",
        "scripts/cast.ts",
        "ren",
        "tomas",
      ],
      { cwd: path.resolve(process.cwd(), "../packages/human"), encoding: "utf8" },
    ),
  );
  const renHeight: number | undefined = ren.parameters.body.anatomy.stature;
  const tomasHeight: number | undefined = tomas.parameters.body.anatomy.stature;
  if (renHeight === undefined || tomasHeight === undefined)
    throw new Error("Both performers in the reach example need a stated height.");
  return (
    <div className="am-landing">
      {/* Hero */}
      <section className="am-hero" aria-labelledby="am-hero-title">
        <div className="am-hero-copy">
          <h1 id="am-hero-title">
            Stage a screenplay
            <br />
            <em>in 3D.</em>
          </h1>
          <div className="am-hero-side">
            <p className="am-hero-lede">
              Write the scene with your coding agent. AutoMovie computes each
              frame from the staging, so you can render the same performance
              as a film or as a motion hint for video diffusion.
            </p>
            <div className="am-hero-actions">
              <Link className="am-button am-button-primary" href="/docs/">
                Read the docs
              </Link>
              <Link className="am-button" href="/docs/sdk/">
                Explore the SDK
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
            When does Kai
            <br />drop his guard?
          </h2>
          <div className="am-why-columns">
            <p>
              If Kai drops his guard before Ren feints, the ending changes.
              Stage the feint, the reaction and the kick on one timeline.
              Scrub through the exchange to check what Kai could see.
            </p>
            <p>
              Render the shot with the pose or depth guidance your video
              model accepts. Compare the resulting take with the staged frames
              to see whether the model kept the order of events.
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
            In this abridged example, a fighter’s stance in the brief
            determines which hand he leads with in the ring.{" "}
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
                Give each exchange a heading. The first beat cites the
                decision behind Ren’s feint so a reviewer can check it.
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
                Split the scene into two exchanges. This outline shows which
                beats each TypeScript module stages.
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
                Choose the guide passes for the shot. Each uses the same
                camera and frame times as the picture.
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
              Follow a decision through this example to the beat and the code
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
                An edit to a beat or its sources calls for another reading
                of the affected passages.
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
            Compose a new action.
          </h2>
          <p>
            Start with a walk, a turn or a reach. Combine motion templates
            with your own paths and constraints. To have a fighter catch the
            rope as he falls, name the hand, the point on the rope and the
            moment they meet. Choose a prop from the{" "}
            <Link className="am-text-link" href="/archetypes/">
              archetype catalogue
            </Link>{" "}
            or declare one with the contact sites the scene needs. Open a{" "}
            <Link className="am-text-link" href="/motions/">
              motion study
            </Link>{" "}
            to play a scene and inspect its contacts.
          </p>
        </header>
      </section>

      {/* Staging and verification */}
      <section className="am-motion" aria-labelledby="am-motion-title">
        <h2 id="am-motion-title" className="am-section-title">
          Change the cast.
          <br />
          Check the reach.
        </h2>
        <div className="am-motion-copy">
          <p>
            In the example cast, {ren.name} stands {renHeight}&nbsp;mm tall
            and {tomas.name} stands {tomasHeight}&nbsp;mm tall. Give{" "}
            {tomas.name} the same jab on the same beat and compile the
            exchange again. Does the glove still reach the guard? Compare
            the picture with the reported contact errors.
          </p>
          <p>
            Use polygon figures to judge timing and silhouettes. For a
            detailed 3D shot, check the generated skin and clothing through
            the turn, especially where the gloves pass the sleeves.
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
            <p>Create the folder and install its packages.</p>
            <CopyCommand command="npx automovie create my-film" />
            <CopyCommand command="cd my-film" />
            <CopyCommand command="pnpm install" />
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
              Read the screenplay, watch the decisive exchange and review
              the complete hint at normal speed.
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
    </div>
  );
}
