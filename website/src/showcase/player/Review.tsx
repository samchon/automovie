import type { IAutoMovieErrorBase, IAutoMoviePlayback, IAutoMovieVector3 } from "@automovie/interface";
import { type ReactElement, useEffect, useState } from "react";

import type { IInspection } from "../runtime/draw";
import type { ILoads, ISession } from "../runtime/types";
import { Stills } from "./Stills";
import styles from "./showcase.module.css";

interface IProps {
  readonly inspection: IInspection;
  readonly session: ISession;
  readonly playback?: IAutoMoviePlayback;
  readonly rate?: number;
}

function vector({ x, y, z }: IAutoMovieVector3): string {
  return [x, y, z].map((value) => value.toFixed(3)).join(", ");
}

function seek(playback: IAutoMoviePlayback, seconds: number): void {
  playback.pause();
  playback.currentTime = seconds;
}

function Contacts({ inspection, session, playback, rate }: IProps): ReactElement {
  const [second, setSecond] = useState(0);
  const [snapshot, setSnapshot] = useState<ILoads>();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  useEffect(() => {
    if (!playback) return;
    setSecond(playback.currentTime);
    return playback.presented(({ mediaTime }) => setSecond(mediaTime));
  }, [playback]);
  async function measure(): Promise<void> {
    playback?.pause();
    setPending(true);
    setError(undefined);
    setSnapshot(undefined);
    try {
      const displayed = inspection.measured();
      setSnapshot(displayed?.second === second ? displayed : await session.readLoads(second));
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error));
    } finally {
      setPending(false);
    }
  }
  return (
    <section>
      <h3>Declared contacts</h3>
      {rate !== undefined && <p>Frame {Math.round(second * rate)} · {second.toFixed(3)} s</p>}
      {playback && (
        <ul>
          {Array.from(inspection.active(), (index) => {
            const { name, interval } = inspection.relations[index]!;
            return (
              <li key={index}>
                <code>{name}</code> · {interval.start.toFixed(3)}–{interval.end.toFixed(3)} s
              </li>
            );
          })}
          {!inspection.active().length && <li>No active relations.</li>}
        </ul>
      )}
      <p>A declared relation alone does not establish support. Read the load at the displayed frame.</p>
      <p>Turn on contact marks to locate active rigid frames. Force arrows show measured loads. A flagged point identifies a missing load.</p>
      {!!inspection.measured()?.findings.length && (
        <details>
          <summary>Load findings at the displayed frame</summary>
          <Findings findings={inspection.measured()!.findings} playback={playback} />
        </details>
      )}
      <button type="button" onClick={measure} disabled={pending || !playback}>
        {pending ? "Reading loads…" : "Read contact loads"}
      </button>
      {error && <p role="alert">{error}</p>}
      {snapshot && (
        <>
          <h4>Loads at {snapshot.second.toFixed(3)} s</h4>
          {!snapshot.loads?.some(Boolean) && <p>No support values returned.</p>}
          <ul>
            {snapshot.loads?.map((load, index) => load && (
              <li key={index}>
                <code>{inspection.relations[index]?.name}</code>{" "}
                {load.type === "unknown" ? load.missing : (
                  <>Force ({vector(load.force)}) N at ({vector(load.point)}) m. Moment ({vector(load.moment)}) N·m.</>
                )}
              </li>
            ))}
          </ul>
          <Findings findings={snapshot.findings} playback={playback} />
        </>
      )}
    </section>
  );
}

function Findings({ findings, playback }: {
  findings: readonly IAutoMovieErrorBase[];
  playback?: IAutoMoviePlayback;
}): ReactElement {
  return (
    <ol className={styles.findings}>
      {findings.map(({ severity, domain, kind, path, reason, fix, location }, index) => (
        <li key={index}>
          <strong data-severity={severity}>{severity} · {domain} · {kind}</strong>{" "}
          <code>{path}</code>
          <p>{reason}</p>
          <p>{fix}</p>
          {location?.filmTime === undefined ? <small>No time supplied.</small> : (
            <button type="button" disabled={!playback} onClick={() => playback && seek(playback, location.filmTime!)}>
              Show at {location.filmTime.toFixed(3)} s
            </button>
          )}
        </li>
      ))}
    </ol>
  );
}

export function Review({ id, inspection, session, playback, rate }: IProps & { id: string }): ReactElement {
  const { events, checks, findings, notes, audit } = inspection;
  return (
    <div className={styles.review}>
      <section>
        <h3>Review points</h3>
        <p>Cast · {inspection.roles.join(", ")}</p>
        {!!inspection.props.length && <p>Props · {inspection.props.join(", ")}</p>}
        <ul>{checks.map((text) => <li key={text}>{text}</li>)}</ul>
        <div className={styles.beats}>
          {events.map(({ id, seconds, label }, occurrence) => (
            <button key={id + ":" + occurrence} type="button" disabled={!playback} onClick={() => playback && seek(playback, seconds)}>
              {label} · {seconds.toFixed(3)} s
            </button>
          ))}
        </div>
      </section>
      <Contacts inspection={inspection} session={session} playback={playback} rate={rate} />
      <section className={styles.audit}>
        <h3>Staging audit · {audit.state}</h3>
        <p>Polygon preview. Clearance between all pairs has not been certified.</p>
        {playback && <Stills id={id} inspection={inspection} playback={playback} />}
        {notes.map((note, index) => <p key={index}>{note}</p>)}
        <details>
          <summary>Findings ({findings.length})</summary>
          <Findings findings={findings} playback={playback} />
        </details>
        <details>
          <summary>Statements, limits and pair checks</summary>
          <ul className={styles.findings}>
            {audit.items.map(({ judged, state }, index) => {
              if (judged.type === "finding") return null;
              const name = judged.type === "pair" ? judged.entry.a + " / " + judged.entry.b
                : judged.type === "limit" ? judged.entry.limit.body + " / " + judged.entry.limit.part + " / " + judged.entry.limit.field
                : judged.entry.statement.path.join("/");
              const answers = judged.type === "statement" ? judged.entry.answers : [judged.entry.answer];
              return (
                <li key={index}>
                  <code>{name}</code> · {state}
                  {judged.type === "pair" && judged.entry.least && (
                    <p>Least separation {judged.entry.least.value} {judged.entry.least.unit}</p>
                  )}
                  {answers.map(({ worst, outcome, interval, part }, i) => (
                    <p key={i}>
                      {part} {outcome.type} · {interval.start.toFixed(3)}–{interval.end.toFixed(3)} s{" "}
                      {worst !== null && (
                        <button type="button" disabled={!playback} onClick={() => playback && seek(playback, worst)}>
                          Worst at {worst.toFixed(3)} s
                        </button>
                      )}
                    </p>
                  ))}
                </li>
              );
            })}
          </ul>
        </details>
      </section>
    </div>
  );
}
