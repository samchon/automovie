"use client";

import { SITE_BASE } from "../../SITE_BASE";
import type { ChangeEvent, ReactElement } from "react";
import { useEffect, useReducer, useRef, useState } from "react";

import type { IPhotoSilhouette } from "@automovie/recovery/photo";
import { PhotoControls } from "./PhotoControls";
import { PhotoInput } from "./PhotoInput";
import { AutoMovieRecoveryPhotoSession } from "@automovie/recovery/photo";
import { NumberField } from "./PhotoEditor";
import { PhotoResult } from "./PhotoResult";
import type { IHead } from "./resolvePhotoParameters";
import type { IPhotoSheet, IMarks, Orientation } from "./photoMarks";
import { readMeasurements } from "./readMeasurements";

type Outcome = Awaited<ReturnType<typeof readMeasurements>>;

export function PhotoWorkspace({ heads }: { heads: IHead[] }): ReactElement {
  const next = useRef(1);
  const [photos, setPhotos] = useState<IPhotoSheet[]>([]);
  const [generation, resetControls] = useReducer((n: number): number => n + 1, 0);
  const [active, setActive] = useState<number>();
  const [stature, setStature] = useState<number>();
  const [outcome, setOutcome] = useState<Outcome>();
  const [pending, setPending] = useState(false);
  const revision = useRef(0);
  const [session] = useState(() => new AutoMovieRecoveryPhotoSession(SITE_BASE + "/models/photo"));
  useEffect(() => (): void => session.close(), [session]);

  function invalidate(): void {
    resetControls();
    ++revision.current;
    setPending(false);
    setOutcome(undefined);
  }

  function add(type: Orientation, event: ChangeEvent<HTMLInputElement>): void {
    const files: File[] = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (!files.length) return;
    invalidate();
    if (files.some((file: File) => !["image/jpeg", "image/png", "image/webp"].includes(file.type))) {
      setOutcome({ problem: "Choose JPEG, PNG or WebP files." });
      return;
    }
    const added: IPhotoSheet[] = files.map((file: File): IPhotoSheet => ({
      id: next.current++, type, file, marks: { levels: {}, spans: {} },
    }));
    setPhotos([...photos, ...added]);
    setActive(added[0]!.id);
  }

  function remove(id: number): void {
    invalidate();
    const kept: IPhotoSheet[] = photos.filter((sheet: IPhotoSheet): boolean => sheet.id !== id);
    setPhotos(kept);
    if (kept.length === 0) session.close();
    if (id === active) setActive(kept[0]?.id);
  }

  function edit(id: number, marks: IMarks): void {
    invalidate();
    setPhotos((all) => all.map((sheet) => sheet.id === id ? { ...sheet, marks } : sheet));
  }

  function guide(id: number, silhouette: IPhotoSilhouette | null, face: IPhotoSheet["face"]): void {
    resetControls();
    setPhotos((all) => all.map((sheet) => sheet.id === id ? { ...sheet, silhouette, face } : sheet));
  }

  async function measure(): Promise<void> {
    const run: number = ++revision.current;
    setPending(true);
    setOutcome(undefined);
    try {
      const result: Outcome = await readMeasurements(photos, stature);
      if (revision.current === run) setOutcome(result);
    } catch {
      if (revision.current === run) setOutcome({ problem: "Could not load the measurement tools. Try again." });
    } finally {
      if (revision.current === run) setPending(false);
    }
  }

  return <>
    <section className="am-panel" aria-label="Source photos">
      <div className="am-photo-sources">
        <label>Front photos<input type="file" multiple accept="image/jpeg,image/png,image/webp"
          onChange={(event): void => add("front", event)} /></label>
        <label>Side photos<input type="file" multiple accept="image/jpeg,image/png,image/webp"
          onChange={(event): void => add("side", event)} /></label>
        <NumberField label="Known height (mm, optional)" value={stature} change={(n): void => { invalidate(); setStature(n); }} />
      </div>
      <p className="am-muted">Without a height or scale reference, measurements are fractions of height.</p>
    </section>
    {photos.length > 0 && <section className="am-panel">
      <h2>Mark the photos</h2>
      <p>Start with the top of the head and the standing surface on each photo. Mark the same sites across views.
        Skip anything hidden. Use another angle if needed.</p>
      <div className="am-photo-actions">
        {photos.map(({ id, type }, index) => <button key={id} type="button" aria-pressed={active === id}
          onClick={(): void => setActive(id)}>{index + 1} · {type}</button>)}
        <button type="button" onClick={(): void => { invalidate(); session.close(); setPhotos([]); setActive(undefined); setStature(undefined); }}>
          Clear photos
        </button>
      </div>
      {photos.map((sheet: IPhotoSheet) => <PhotoInput key={sheet.id} active={sheet.id === active} sheet={sheet} session={session}
        guide={(mask, face): void => guide(sheet.id, mask, face)}
        remove={(): void => remove(sheet.id)} update={(marks): void => edit(sheet.id, marks)} />)}
      <button className="am-button am-button-primary" type="button" disabled={pending} onClick={measure}>
        Measure all views
      </button>
    </section>}
    {pending && <p role="status">Reading marks…</p>}
    {outcome && "problem" in outcome && <p role="alert">{outcome.problem}</p>}
    {photos.length > 0 && <PhotoControls key={generation} photos={photos} />}
    <PhotoResult key={generation} heads={heads} photos={photos} measurement={outcome && "measurement" in outcome ? outcome.measurement : undefined} />
  </>;
}
