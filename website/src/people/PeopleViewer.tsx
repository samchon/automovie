"use client";

import { type ReactElement, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { TurnedCanvas } from "../stage/TurnedCanvas";
import { FIGURE_RANGES } from "./FIGURE_RANGES";
import type { IFigure, IPerson } from "./IPerson";
import { PersonRequest } from "./PersonRequest";
import type { IPeopleView } from "./mountPerson";
import { nearestPerson } from "./nearestPerson";
import styles from "./people.module.css";

const SEXES: readonly { readonly sex: IFigure["sex"]; readonly label: string }[] = [
  { sex: "female", label: "Woman" },
  { sex: "male", label: "Man" },
];
const SLIDERS: readonly { readonly name: "age" | "height" | "weight"; readonly label: string; readonly unit: string }[] = [
  { name: "age", label: "Age", unit: "years" },
  { name: "height", label: "Height", unit: "cm" },
  { name: "weight", label: "Weight", unit: "kg" },
];

/**
 * Choose a finished person or build one locally from the same controls.
 *
 * @param people At least one.
 */
export function PeopleViewer({ people }: { people: readonly IPerson[] }): ReactElement {
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<IPeopleView | null>(null);
  const [{ figure, person, request }, setSelection] = useState<{
    figure: IFigure; person?: IPerson; request: PersonRequest;
  }>(() => ({ figure: people[0]!, person: people[0]!, request: new PersonRequest(0, people[0]!.id) }));
  const [shown, setShown] = useState<{ request: PersonRequest; state: "ready" | "failed"; findings: string }>();
  const build = !person;
  const { id, name, age, height, weight } = person ?? { ...figure, id: "figure", name: "Your figure" };
  const state = shown?.request === request ? shown.state : "loading";
  const ready = state === "ready";

  function select(next: IFigure, local: boolean, time: number): void {
    const selected = local ? undefined : nearestPerson(next, people);
    setSelection({ figure: next, person: selected, request: request.select(canvas.current!, selected?.id ?? next, time) });
  }

  useEffect(() => () => {
    view.current?.unmount();
    view.current = null;
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    import("./mountPerson")
      .then(async ({ mountPerson }) => {
        if (controller.signal.aborted) return;
        view.current ??= mountPerson(canvas.current!);
        await view.current.show(request, controller.signal, (findings, copied) => {
          request.finish(canvas.current!, { copied }, () => {
            flushSync(() => setShown({ request, state: "ready", findings }));
          });
        });
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) request.finish(canvas.current!, "failed", () => {
          flushSync(() => setShown({ request, state: "failed", findings: error instanceof Error ? error.message : "" }));
        });
      });
    return () => {
      controller.abort();
    };
  }, [request]);

  return (
    <main className="am-app">
      <div className="am-catalogue">
        <header className="am-catalogue-head">
          <h1>People</h1>
          <p>Choose a person and drag the picture to look around.</p>
        </header>
        <div className={styles.columns} data-person={id} data-state={state} data-request={request.id}>
          <div className={styles.view} aria-busy={state === "loading"}>
            <TurnedCanvas canvas={canvas} label={name} turn={(...by) => view.current?.turn(...by)} />
            {state === "loading" ? <p className="am-turned-note" role="status">{build ? "Building and fitting clothing…" : "Loading…"}</p> : null}
            {state === "failed" ? <p className="am-turned-note" role="alert">{build
              ? "This figure could not be shown. Change the measurements or choose a finished person."
              : "This person did not load. Reload the page to try again."}</p> : null}
          </div>
          <div className={styles.side}>
            <section aria-label="Finished people">
              <div className="am-chips">
                {people.map((person) => (
                  <button
                    key={person.id}
                    type="button"
                    className="am-chip"
                    aria-pressed={person.id === id}
                    onClick={(event) => select(person, false, event.timeStamp)}
                  >
                    {person.name}
                  </button>
                ))}
              </div>
              <p className={styles.shown} aria-live="polite">
                {name}, {age} years, {height}&nbsp;cm, {weight}&nbsp;kg
              </p>
            </section>
            <section aria-labelledby="am-describe">
              <h2 id="am-describe">Describe someone</h2>
              <label>
                <input type="checkbox" checked={build} onChange={(event) => select(figure, event.target.checked, event.timeStamp)} />
                Build from measurements on this device
              </label>
              <p className="am-muted">
                {build
                  ? "Each edit builds a new adult and fits the clothing. Choose a finished person to stop."
                  : "Your choices bring up the nearest finished person."}
              </p>
              <div className="am-chips" role="group" aria-label="Sex">
                {SEXES.filter(({ sex }) => people.some((person) => person.sex === sex)).map(({ sex, label }) => (
                  <button
                    key={sex}
                    type="button"
                    className="am-chip"
                    aria-pressed={figure.sex === sex}
                    onClick={(event) => select({ ...figure, sex }, build, event.timeStamp)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {SLIDERS.map(({ name: input, label, unit }) => (
                <label key={input} className={styles.slider}>
                  <span>{label}</span>
                  <output>{figure[input]} {unit}</output>
                  <input
                    type="range"
                    aria-label={label}
                    min={FIGURE_RANGES[input][0]}
                    max={FIGURE_RANGES[input][1]}
                    step={1}
                    value={figure[input]}
                    onChange={(event) => select({ ...figure, [input]: Number(event.target.value) }, build, event.timeStamp)}
                  />
                </label>
              ))}
              {state !== "loading" && shown?.findings && <details>
                <summary>Build findings</summary>
                <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{shown.findings}</p>
              </details>}
            </section>
            <div className={styles.zoom} role="group" aria-label="View">
              <button type="button" aria-label="Zoom in" disabled={!ready} onClick={() => view.current?.turn(0, 0, 1 / 1.2)}>+</button>
              <button type="button" aria-label="Zoom out" disabled={!ready} onClick={() => view.current?.turn(0, 0, 1.2)}>−</button>
              <button type="button" disabled={!ready} onClick={() => view.current?.reset()}>Reset view</button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
