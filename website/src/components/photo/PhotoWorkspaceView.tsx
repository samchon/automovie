"use client";

import {
  AutoMovieRecoveryPhotoSession,
  type IPhotoSilhouette,
} from "@automovie/recovery/photo";
import {
  type ChangeEvent,
  type ReactElement,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";

import { SITE_BASE } from "../../SITE_BASE";
import { PhotoControls } from "./PhotoControls";
import { NumberField } from "./PhotoEditor";
import { PhotoInput } from "./PhotoInput";
import { PhotoResult } from "./PhotoResult";
import {
  type IMarks,
  type IPhotoSheet,
  type Orientation,
  VIEWS,
} from "./photoMarks";
import { readMeasurements } from "./readMeasurements";
import type { IHead } from "./resolvePhotoParameters";

/** Without a measurement, `problem` says why. */
type Outcome = Partial<Awaited<ReturnType<typeof readMeasurements>>>;

/** The interactive workspace that measures a person from local photographs. */
export function PhotoWorkspaceView({ heads }: { heads: IHead[] }): ReactElement {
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
        {VIEWS.map((view) => <label key={view}>{view[0]!.toUpperCase() + view.slice(1)} photos<input type="file" multiple
          accept="image/jpeg,image/png,image/webp" onChange={(event): void => add(view, event)} /></label>)}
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
    {outcome?.problem && <p role="alert">{outcome.problem}</p>}
    {photos.length > 0 && <PhotoControls key={generation} photos={photos} />}
    <PhotoResult key={generation} heads={heads} photos={photos} measurement={outcome?.measurement} />
  </>;
}
