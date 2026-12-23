import { SITE_BASE } from "../../SITE_BASE";
import type { ReactElement } from "react";
import { useState } from "react";

import { PHOTO_FIT_LEVELS } from "@automovie/recovery/photo";
import { fitPhotoProfile } from "@automovie/recovery/photo";
import type { IControl } from "@automovie/recovery/photo";
import { mpfbControls, mpfbDocument } from "@automovie/recovery/photo";
import type { IPhotoSheet } from "./photoMarks";
import { savePhotoFile } from "./savePhotoFile";

/** A fresh instance owns each set of aligned masks and confirmed marks. */
export function PhotoControls({ photos }: { photos: readonly IPhotoSheet[] }): ReactElement {
  const [rows, setRows] = useState<IControl[]>();
  const [pending, setPending] = useState(false);
  const [problem, setProblem] = useState("");

  async function estimate(): Promise<void> {
    setProblem("");
    setRows(undefined);
    const profile: (number | null)[] = fitPhotoProfile(photos, PHOTO_FIT_LEVELS);
    if (!profile.slice(0, PHOTO_FIT_LEVELS.length).some((value) => value !== null)) {
      setProblem("Find guides on a front photo and mark the top of the head and the standing surface. Keep the whole outline in view.");
      return;
    }
    setPending(true);
    try {
      const { estimatePhotoControls } = await import("@automovie/recovery/photo");
      const fit = await estimatePhotoControls(profile, SITE_BASE + "/models/photo");
      if (!fit) {
        setProblem("No fit was available. Check the outline and marks, or try adding a side photo.");
        return;
      }
      const controls: IControl[] | null = mpfbControls(fit.controls, fit.errors);
      if (controls) setRows(controls);
      else setProblem("The model returned unusable controls. Try another photo.");
    } catch {
      setProblem("The shape model could not run. Try again or use the Human measurements separately.");
    } finally {
      setPending(false);
    }
  }

  return <section className="am-panel">
    <h2>MPFB shape controls (preview)</h2>
    <p>Find guides and mark the top of the head and the standing surface in a front photo.
      Repeat on a side photo for a depth profile. Clothing and arms touching the torso can widen the outline.</p>
    <p>The model fits a synthetic character to the outline. Names such as Gender and Age refer only to character
      sliders. The settings stay separate from Human measurements.</p>
    <button type="button" disabled={pending} onClick={estimate}>Estimate MPFB controls</button>
    {pending && <p role="status">Estimating shape controls on this device…</p>}
    {problem && <p role="alert">{problem}</p>}
    {rows && <>
      <p role="status">Adjust each slider from 0 to 1. The error is the mean absolute difference on held-out
        synthetic characters with complete readings for the same views. Missing rows, pose and
        clothing can change the error on this photo.</p>
      <div className="am-photo-table">
        <table>
          <thead><tr><th>MPFB slider</th><th>Setting</th><th>Mean error</th></tr></thead>
          <tbody>{rows.map(({ modifier, value, error }) =>
            <tr key={modifier}>
              <th scope="row"><label htmlFor={modifier}>{modifier.split("/")[1]}</label></th>
              <td><div className="am-photo-slider">
                <input id={modifier} type="range" min={0} max={1} step="any" value={value}
                  onChange={(event): void => {
                    const next: number = event.currentTarget.valueAsNumber;
                    setRows(rows.map((r) => r.modifier === modifier ? { ...r, value: next } : r));
                  }} />
                <output htmlFor={modifier}>{value.toFixed(3)}</output>
              </div></td>
              <td>{error.toFixed(3)}</td>
            </tr>)}</tbody>
        </table>
      </div>
      <div className="am-photo-actions">
        <button type="button" onClick={() => setRows(rows.map((r) => ({ ...r, value: r.initial })))}>Reset sliders</button>
        <button type="button" onClick={() => savePhotoFile(mpfbDocument(rows), "automovie.mhm")}>Save MPFB settings (.mhm)</button>
      </div>
    </>}
  </section>;
}
