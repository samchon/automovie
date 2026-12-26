"use client";

import { type ReactElement, Suspense, lazy, useEffect, useState } from "react";

import { studies } from "../catalog/studies";
import styles from "./showcase.module.css";

const Inspector = lazy(() => import("./Inspector"));
const groups = [...new Set(studies.map(({ group }) => group))];

interface ISelection {
  id: string;
  request: string;
}

function address(): ISelection {
  const params = new URLSearchParams(location.search);
  const id = params.get("scene") ?? "";
  params.delete("scene");
  return { id, request: params.toString() };
}

/** Nothing from a scene or the WebGL inspector is needed for browsing. */
export function Showcase(): ReactElement {
  const [selection, setSelection] = useState<ISelection>({ id: "", request: "" });
  const [group, setGroup] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const read = (): void => setSelection(address());
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  const selected = studies.find(({ id }) => id === selection.id);
  const query = search.trim().toLowerCase().replaceAll(" ", "-");
  const visible = studies.filter((study) =>
    (!group || study.group === group) &&
    (study.id.includes(query) || study.title.toLowerCase().includes(search.trim().toLowerCase())),
  );
  function select(id: string): void {
    if (id === selection.id) return;
    history.pushState(null, "", id ? "?scene=" + encodeURIComponent(id) : location.pathname);
    setSelection(address());
  }
  return (
    <main className={styles.showcase}>
      <header className={styles.heading}>
        <h1>Motion studies</h1>
        <p>Choose a scene to inspect the movement, step through a contact and read the compiler’s findings.</p>
      </header>
      <div className={styles.workspace}>
        <aside className={styles.library} aria-label="Motion catalogue">
          <label>
            Search scenes
            <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <label>
            Category
            <select value={group} onChange={(event) => setGroup(event.target.value)}>
              <option value="">All categories</option>
              {groups.map((name) => <option key={name}>{name}</option>)}
            </select>
          </label>
          <div className={styles.list}>
            {visible.map((study) => (
              <button
                type="button"
                key={study.id}
                data-scene-id={study.id}
                aria-pressed={study === selected}
                onClick={() => select(study.id)}
              >
                <small>{study.group}</small>
                <span data-scene-title="">{study.title}</span>
              </button>
            ))}
            {!visible.length && <p>No matching scenes. Try another category or search.</p>}
          </div>
        </aside>
        <section className={styles.stage} aria-label="Selected scene">
          {!selected ? (
            selection.id ? <p role="alert">Unknown scene <code>{selection.id}</code>. Choose a scene from the catalogue.</p> : (
              <div className={styles.intro}>
                <h2>Start with a quiet stand</h2>
                <p>Follow the chest and spine through a breath. Then stop on each blink and check the feet against the floor.</p>
                <button type="button" onClick={() => select("idle-quiet-stand")}>Open quiet stand</button>
                <p>Each scene is prepared locally. Complex interactions can take several minutes.</p>
              </div>
            )
          ) : (
            <>
              <header className={styles.selected}>
                <div>
                  <h2>{selected.title}</h2>
                  <code>{selected.id} · seed {selected.seed}</code>
                </div>
                <button type="button" onClick={() => select("")}>Close scene</button>
              </header>
              <Suspense fallback={<p role="status">Loading the inspector…</p>}>
                <Inspector key={selected.id} study={selected} request={selection.request} />
              </Suspense>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
