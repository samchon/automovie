import { compareMarks } from "@automovie/recovery/photo";
import type { IPhotoMarks } from "@automovie/recovery/photo";
import type { ReactElement } from "react";

import { LABELS } from "./photoMarks";
import type { IPreview } from "./resolvePhotoParameters";

interface IProps {
  views: IPhotoMarks[];
  preview: IPreview;
  stature?: number;
}

/** Compare the current resolved dimensions with the original marks after each edit. */
export function PhotoComparison({ views, preview, stature }: IProps): ReactElement | null {
  const result = compareMarks(views, preview.measures, stature);
  if (!result.success) return <p role="alert">{result.errors.map((error) => error.fix).join(" ")}</p>;
  if (!result.value.length) return null;
  return <details open>
    <summary>Check the edits against the photos</summary>
    <p>A positive difference means the model exceeds the marked span or the clothing limit.
      A positive row difference puts the waist below the mark. Relative rows compare proportions only.
      These projections assume a level camera and a straight pose.</p>
    <div className="am-photo-table">
      <table>
        <thead><tr>
          <th>Measurement</th><th>Photo</th><th>Scale</th><th>Marked span or limit</th><th>Projected</th>
          <th>Difference</th><th>Row difference</th><th>Minimum shift</th>
        </tr></thead>
        <tbody>{result.value.map((row) => <tr key={row.view + ":" + row.field}>
          <th scope="row">{row.field === "stature" ? "Height" : LABELS[row.field]}</th>
          <td>{row.view + 1}</td><td>{row.scale}</td>
          <td>{row.upperBound === null ? row.observed.toFixed(2) : "At most " + row.upperBound.toFixed(2)} px</td>
          <td>{row.projected.toFixed(2)} px</td>
          <td>{row.residual.toFixed(2)} px</td>
          <td>{row.rowResidual === null ? "Unavailable" : row.rowResidual.toFixed(2) + " px"}</td>
          <td>{row.minimumShift.toFixed(2)} px</td>
        </tr>)}</tbody>
      </table>
    </div>
    <p>At least one endpoint of the measured span or its scale reference must move by the minimum shift
      to reconcile that row. Perspective, clothing and pose can also explain a difference.</p>
  </details>;
}
