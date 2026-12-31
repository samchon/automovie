"use client";

import { type ReactElement, useEffect, useRef, useState } from "react";

import { REDUCED_MOTION } from "../../stage/REDUCED_MOTION";
import { TurnedCanvas } from "../../stage/TurnedCanvas";
import type { IMotion } from "../catalog/MOTIONS";
import { describeMotion } from "../runtime/describeMotion";
import type { IMotionView } from "./mountMotion";
import styles from "./motions.module.css";

/** The opened example: a large picture that plays, stops, runs to any second and turns. */
export function MotionStage({ motion: { id, title, text }, close }: {
  motion: IMotion;
  close: () => void;
}): ReactElement {
  const canvas = useRef<HTMLCanvasElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const view = useRef<IMotionView | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const [playing, setPlaying] = useState(false);
  const [second, setSecond] = useState(0);
  const [duration, setDuration] = useState(0);
  const [report, setReport] = useState<ReturnType<typeof describeMotion>>();

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const element = canvas.current!;
    setState("loading");
    setReport(undefined);
    setSecond(0);
    heading.current!.focus();
    import("./mountMotion")
      .then(({ mountMotion }) => mountMotion(id, element, setSecond, signal))
      .then((mounted) => {
        if (signal.aborted) return mounted.unmount();
        view.current = mounted;
        setReport(describeMotion(mounted.findings, mounted.checks));
        setDuration(mounted.duration);
        setState("ready");
        play(!window.matchMedia(REDUCED_MOTION).matches);
      })
      .catch(() => {
        if (!signal.aborted) setState("failed");
      });
    return () => {
      controller.abort();
      view.current?.unmount();
      view.current = null;
    };
  }, [id]);

  function play(on: boolean): void {
    view.current?.play(on);
    setPlaying(on);
  }
  const ready = state === "ready";
  return (
    <section className={styles.stage} aria-label={title} data-motion={id} data-state={state}>
      <header className={styles.opened}>
        <div>
          <h2 ref={heading} tabIndex={-1}>{title}</h2>
          <p>{text}</p>
        </div>
        <button type="button" onClick={close}>Close</button>
      </header>
      <div className={styles.view} aria-busy={state === "loading"}>
        <TurnedCanvas canvas={canvas} label={title} turn={(...by) => view.current?.turn(...by)} />
        {state === "loading" ? <p className="am-turned-note" role="status">Loading…</p> : null}
        {state === "failed" ? <p className="am-turned-note" role="alert">This example did not load. Reload the page to try again.</p> : null}
      </div>
      <div className={styles.controls} role="group" aria-label="Playback">
        <button type="button" className={styles.play} disabled={!ready} onClick={() => play(!playing)}>
          {playing ? "Pause" : "Play"}
        </button>
        <input
          type="range"
          aria-label="Time"
          aria-valuetext={`${second.toFixed(1)} of ${duration.toFixed(1)} seconds`}
          min={0}
          // A share of the example, since a slider keeps 15 digits and may never reach a length with more.
          max={1}
          step="any"
          value={ready ? second / duration : 0}
          disabled={!ready}
          onChange={(event) => {
            play(false);
            view.current?.seek(Number(event.target.value) * duration);
          }}
        />
        <button type="button" aria-label="Zoom in" disabled={!ready} onClick={() => view.current?.turn(0, 0, 1 / 1.2)}>+</button>
        <button type="button" aria-label="Zoom out" disabled={!ready} onClick={() => view.current?.turn(0, 0, 1.2)}>−</button>
        <button type="button" disabled={!ready} onClick={() => view.current?.reset()}>Reset view</button>
      </div>
      <p className="am-muted am-hint">Drag the picture to look around.</p>
      {report?.summary && <details>
        <summary>{title} · {report.summary}</summary>
        <pre className="am-message">{report.text}</pre>
      </details>}
    </section>
  );
}
