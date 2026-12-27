"use client";

import { type ReactElement, useEffect, useRef, useState } from "react";

import { TurnedCanvas } from "../stage/TurnedCanvas";
import { FIGURE_RANGES } from "./FIGURE_RANGES";
import type { IFigure, IPerson } from "./IPerson";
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
 * A finished person that a visitor chooses and turns.
 *
 * The inputs choose among the people whom the build finished, because a skin
 * takes minutes to build.
 *
 * @param people At least one.
 */
export function PeopleViewer({ people }: { people: readonly IPerson[] }): ReactElement {
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<IPeopleView | null>(null);
  const [figure, setFigure] = useState<IFigure>(people[0]!);
  const [shown, setShown] = useState<{ id: string; state: "ready" | "failed" }>();
  const { id, name, age, height, weight } = nearestPerson(figure, people);
  const state = shown?.id === id ? shown.state : "loading";
  const ready = state === "ready";

  useEffect(() => () => {
    view.current?.unmount();
    view.current = null;
  }, []);

  useEffect(() => {
    const request = new AbortController();
    setShown(undefined);
    import("./mountPerson")
      .then(async ({ mountPerson }) => {
        if (request.signal.aborted) return;
        view.current ??= mountPerson(canvas.current!);
        await view.current.show(id, request.signal);
        if (!request.signal.aborted) setShown({ id, state: "ready" });
      })
      .catch(() => {
        if (!request.signal.aborted) setShown({ id, state: "failed" });
      });
    return () => {
      request.abort();
    };
  }, [id]);

  return (
    <main className="am-app">
      <div className="am-catalogue">
        <header className="am-catalogue-head">
          <h1>People</h1>
          <p>Choose a person and drag the picture to look around.</p>
        </header>
        <div className={styles.columns} data-person={id} data-state={state}>
          <div className={styles.view} aria-busy={state === "loading"}>
            <TurnedCanvas canvas={canvas} label={name} turn={(...by) => view.current?.turn(...by)} />
            {state === "loading" ? <p className="am-turned-note" role="status">Loading…</p> : null}
            {state === "failed" ? <p className="am-turned-note" role="alert">This person did not load. Reload the page to try again.</p> : null}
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
                    onClick={() => setFigure(person)}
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
              <p className="am-muted">
                These people were built before you came. Your choices bring up the one who comes nearest.
              </p>
              <div className="am-chips" role="group" aria-label="Sex">
                {SEXES.filter(({ sex }) => people.some((person) => person.sex === sex)).map(({ sex, label }) => (
                  <button
                    key={sex}
                    type="button"
                    className="am-chip"
                    aria-pressed={figure.sex === sex}
                    onClick={() => setFigure({ ...figure, sex })}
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
                    min={FIGURE_RANGES[input][0]}
                    max={FIGURE_RANGES[input][1]}
                    step={1}
                    value={figure[input]}
                    onChange={(event) => setFigure({ ...figure, [input]: Number(event.target.value) })}
                  />
                </label>
              ))}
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
