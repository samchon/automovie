import { compareMarks } from "@automovie/recovery/photo";
import type { IPhotoComparison, IPhotoMarks } from "@automovie/recovery/photo";
import { useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";

import { describeFindings, previewFindings } from "../../stage/previewFindings";
import { LABELS } from "./photoMarks";
import type { PhotoSurface, PhotoSurfaceResult } from "./PhotoSurface";
import type { IPreview } from "./resolvePhotoParameters";

interface IProps {
  views: IPhotoMarks[];
  preview?: IPreview;
  stature?: number;
}

/** Reuse one surface reader across edits and discard any outstanding obsolete request. */
export function PhotoComparison({ views, preview, stature }: IProps): ReactElement | null {
  const reader = useRef<PhotoSurface | null>(null);
  const pending = useRef<AbortController | null>(null);
  const [surface, setSurface] = useState<PhotoSurfaceResult | null>();
  function stop(): void {
    pending.current?.abort();
    pending.current = null;
    reader.current?.close();
    reader.current = null;
  }
  useEffect(() => stop, []);
  useEffect(() => {
    setSurface(undefined);
    return () => { if (pending.current) stop(); };
  }, [preview, views, stature]);
  async function measure(): Promise<void> {
    if (!preview || pending.current) return;
    const task = new AbortController();
    pending.current = task;
    setSurface(null);
    try {
      const { PhotoSurface } = await import("./PhotoSurface");
      if (task.signal.aborted) return;
      reader.current ??= new PhotoSurface();
      const result = await reader.current.compare({
        parameters: preview.parameters,
        views: views.map(({ type, marks }) => ({ type, marks })),
        stature,
      }, task.signal);
      if (task.signal.aborted) return;
      pending.current = null;
      if (typeof result === "string") stop();
      setSurface(result);
    } catch (error) {
      if (task.signal.aborted) return;
      stop();
      setSurface(error instanceof Error ? error.message : "The browser could not complete the surface check.");
    }
  }
  if (!preview) return null;
  const result = compareMarks(views, preview.measures, stature);
  const { text } = describeFindings(previewFindings(result));
  const problem = text && <p role="alert">{text}</p>;
  if (!result.value?.length) return problem || null;
  const compared = typeof surface === "object" ? surface : null;
  return <details open>
    <summary>Check the edits against the photos</summary>
    {problem}
    <p>A positive difference means the model exceeds the marked span or the clothing limit.
      A positive row difference puts the waist below the mark. Relative rows compare proportions only.
      These projections assume a level camera and a straight pose.</p>
    <h4>Resolved dimensions</h4>
    <Rows rows={result.value} />
    <p>At least one endpoint of the measured span or its scale reference must move by the minimum shift
      to reconcile that row. Perspective, clothing and pose can also explain a difference.</p>
    <h4>Regenerated surface</h4>
    <p>Build the full neutral body on this device. Torso sections exclude the arms.
      The outer shoulder span includes them. Compare only matching poses with unobstructed edges.
      The table omits marks without a floor or a usable section.</p>
    {surface === null
      ? <button type="button" onClick={() => { stop(); setSurface(undefined); }}>Cancel surface check</button>
      : !compared && <button type="button" onClick={measure}>Measure regenerated surface</button>}
    {surface === null && <p role="status">Generating the body and measuring its outline…</p>}
    {typeof surface === "string" && <p role="alert">{surface}</p>}
    {compared && <>
      {compared.problem && <p role="alert">{compared.problem}</p>}
      <Rows rows={compared.rows} />
      {result.value.filter((row) => row.field in views[row.view]!.marks.spans &&
        !compared.rows.some((item) => item.view === row.view && item.field === row.field)
      ).map((row) => <p key={row.view + ":" + row.field}>
        Photo {row.view + 1} · {row.field === "stature" ? "Height" : LABELS[row.field]} section unavailable.
      </p>)}
    </>}
  </details>;
}

function Rows({ rows }: { rows: IPhotoComparison[] }): ReactElement {
  return <div className="am-photo-table">
      <table>
        <thead><tr>
          <th>Measurement</th><th>Photo</th><th>Scale</th><th>Marked span or limit</th><th>Projected</th>
          <th>Difference</th><th>Row difference</th><th>Minimum shift</th>
        </tr></thead>
        <tbody>{rows.map((row) => <tr key={row.view + ":" + row.field}>
          <th scope="row">{row.field === "stature" ? "Height" : LABELS[row.field]}</th>
          <td>{row.view + 1}</td><td>{row.scale}</td>
          <td>{row.upperBound === null ? row.observed.toFixed(2) : "At most " + row.upperBound.toFixed(2)} px</td>
          <td>{row.projected.toFixed(2)} px</td>
          <td>{row.residual.toFixed(2)} px</td>
          <td>{row.rowResidual === null ? "Unavailable" : row.rowResidual.toFixed(2) + " px"}</td>
          <td>{row.minimumShift.toFixed(2)} px</td>
        </tr>)}</tbody>
      </table>
    </div>;
}
