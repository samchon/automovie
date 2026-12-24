import type {
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryCameraView,
  IAutoMovieRecoveryError,
} from "@automovie/interface";

import { createRecoveryCameraChart } from "../camera-calibration/createRecoveryCameraChart";
import { nameRecoveryMembers } from "../operation-results/nameRecoveryMembers";
import { recoveryAdmissionFinding } from "../operation-results/recoveryAdmissionFinding";
import type { IRecoveryCameraViewSelection } from "./IRecoveryCameraViewSelection";

/**
 * Choose the views that a camera can be estimated from. A blank or repeated
 * name, an unstated pixel source and an impossible uncertainty do not change
 * the pixels, so such a view stays with a stand-in. A view whose bytes or
 * calibration give no pixel chart is left out. Every change has its finding.
 */
export function selectRecoveryCameraViews(
  input: Pick<IAutoMovieRecoveryCameraPairInput, "objectId" | "views">,
): IRecoveryCameraViewSelection {
  const findings: IAutoMovieRecoveryError.IAdmission[] = [];
  let objectId: string = input.objectId;
  if (!objectId.trim()) {
    objectId = "unnamed-object";
    findings.push(recoveryAdmissionFinding(
      "$input.objectId", input.objectId, "A nonempty scene identity.",
      `camera-admission: a scene identity is required; the result carries "${objectId}"`,
      "Name the scene shared by all views.",
    ));
  }
  const names: string[] = nameRecoveryMembers(
    input.views.map(({ id }: IAutoMovieRecoveryCameraView): string => id),
    "view",
  );
  const order: number[] = [];
  const unusable: Map<number, string> = new Map();
  const named: IAutoMovieRecoveryCameraView[] = input.views.map(
    (
      view: IAutoMovieRecoveryCameraView,
      index: number,
    ): IAutoMovieRecoveryCameraView => {
      const path: string = `$input.views[${index}]`;
      const result: IAutoMovieRecoveryCameraView = { ...view, id: names[index]! };
      if (result.id !== view.id)
        findings.push(recoveryAdmissionFinding(
          `${path}.id`, view.id, "A nonempty unique view ID.",
          `camera-admission: view ${index} has no name of its own and is called "${result.id}"`,
          "Give each view a distinct name.",
        ));
      if (!view.pixelProvenance.trim()) {
        result.pixelProvenance = "unstated";
        findings.push(recoveryAdmissionFinding(
          `${path}.pixelProvenance`, view.pixelProvenance, "A nonempty pixel source.",
          `camera-admission: the source of the pixels of view ${index} is unstated`,
          "Identify the source of these pixels.",
        ));
      }
      const { focalPx, uncertaintyPx }: IAutoMovieRecoveryCameraView["camera"] = view.camera;
      if (uncertaintyPx !== null && uncertaintyPx < 0) {
        result.camera = { ...view.camera, uncertaintyPx: null };
        findings.push(recoveryAdmissionFinding(
          `${path}.camera.uncertaintyPx`, uncertaintyPx, "A nonnegative uncertainty or null.",
          `camera-admission: the uncertainty of view ${index} is no length and counts as unknown`,
          "Give the measured uncertainty in pixels.",
        ));
      }
      function omit(finding: IAutoMovieRecoveryError.IAdmission): void {
        unusable.set(index, finding.reason);
        findings.push(finding);
      }
      if (
        view.width < 1 || view.height < 1 || view.rgb8.length !== 3 * view.width * view.height
      )
        omit(recoveryAdmissionFinding(
          `${path}.rgb8`, view.rgb8.length, "Three bytes per pixel in a positive raster.",
          `camera-admission: view ${index} has no matching RGB8 bytes and is left out`,
          "Match the RGB8 buffer to the declared width and height.",
        ));
      else if (focalPx[0] <= 0 || focalPx[1] <= 0)
        omit(recoveryAdmissionFinding(
          `${path}.camera.focalPx`, focalPx, "Positive focal lengths.",
          `camera-admission: view ${index} has no positive calibration and is left out`,
          "Supply both focal lengths in pixels.",
        ));
      else {
        const chart: ReturnType<typeof createRecoveryCameraChart> =
          createRecoveryCameraChart(result, `${path}.camera`);
        if (chart.success) order.push(index);
        else omit(chart.errors[0]!);
      }
      return result;
    },
  );
  return { objectId, named, order, unusable, findings };
}
