import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageObservation,
} from "@automovie/interface";

import type { IRecoveryCaptureName } from "../operation-results/IRecoveryCaptureName";
import { nameRecoveryCapture } from "../operation-results/nameRecoveryCapture";
import { nameRecoveryMembers } from "../operation-results/nameRecoveryMembers";
import { recoveryAdmissionFinding } from "../operation-results/recoveryAdmissionFinding";
import type { IRecoveryImageViewSelection } from "./IRecoveryImageViewSelection";
import { prepareRecoveryImageChart } from "./prepareRecoveryImageChart";
import { selectRecoveryImageRows } from "./selectRecoveryImageRows";

/**
 * Keep every view that can be measured. A view without a usable chart or row is
 * left out, a wrong name, hash or quantization is replaced or kept as given, and
 * each is named.
 */
export function selectRecoveryImageViews(
  observation: IAutoMovieRecoveryImageObservation,
): IRecoveryImageViewSelection {
  const named: IRecoveryCaptureName = nameRecoveryCapture(
    observation.objectId,
    observation.frame,
    "$input",
  );
  const findings: IAutoMovieRecoveryError.IAdmission[] = named.findings;
  const views: IAutoMovieRecoveryImageObservation["views"] = [];
  const names: string[] = nameRecoveryMembers(
    observation.views.map(({ id }): string => id),
    "view",
  );
  for (const [index, view] of observation.views.entries()) {
    const path: string = `$input.views[${index}]`;
    const id: string = names[index]!;
    if (id !== view.id)
      findings.push(recoveryAdmissionFinding(
        `${path}.id`,
        view.id,
        "A name that no other view has.",
        `invalid-observation: distinct view identities required; view ${index} is called "${id}"`,
        "Name every view once.",
      ));
    if (!/^[a-f0-9]{64}$/i.test(view.sourceSha256))
      findings.push(recoveryAdmissionFinding(
        `${path}.sourceSha256`,
        view.sourceSha256,
        "The SHA-256 of the encoded source picture.",
        `invalid-observation: the source hash of view ${index} is no SHA-256, so its picture cannot be found again`,
        "Record the hash of the picture's bytes.",
      ));
    if (view.pixelProvenance.trim() === "")
      findings.push(recoveryAdmissionFinding(
        `${path}.pixelProvenance`,
        view.pixelProvenance,
        "How the picture was decoded, cropped and corrected.",
        `invalid-observation: view ${index} does not say where its pixels come from`,
        "Describe the decoding and correction of the picture.",
      ));
    const chart: ReturnType<typeof prepareRecoveryImageChart> = view.width >= 1 && view.height >= 1
      ? prepareRecoveryImageChart(view, path)
      : {
          success: false,
          value: null,
          errors: [
            recoveryAdmissionFinding(
              path,
              { width: view.width, height: view.height },
              "A picture with at least one pixel.",
              "invalid-observation: positive image dimensions required",
              "Supply the size of the picture.",
            ),
          ],
        };
    if (!chart.success) {
      findings.push(...chart.errors);
      continue;
    }
    const quantizationMm: number = view.camera.pixelPitchMm / 2;
    if (view.quantizationMm !== quantizationMm)
      findings.push(recoveryAdmissionFinding(
        `${path}.quantizationMm`,
        view.quantizationMm,
        "Half of the view's pixel pitch.",
        `invalid-observation: the quantization of view ${index} is not half its pixel pitch, ${quantizationMm} mm; the pitch is used`,
        "Keep the quantization that the observation reported.",
      ));
    const rows: IAutoMovieRecoveryImageObservation["views"][number]["rows"] =
      selectRecoveryImageRows(view.rows, chart.value, path, findings);
    if (rows.length === 0) {
      findings.push(recoveryAdmissionFinding(
        `${path}.rows`,
        view.rows.length,
        "At least one occupied row on the pixel chart.",
        `invalid-observation: view ${index} shows no usable row and is left out`,
        "Supply a view in which the subject is visible.",
      ));
      continue;
    }
    views.push({ ...view, id, quantizationMm, rows });
  }
  return {
    observation: {
      ...observation,
      objectId: named.objectId,
      frame: named.frame,
      views,
    },
    findings,
  };
}
