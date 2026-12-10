import type {
  IAutoMovieCameraError,
  IAutoMovieCameraInspection,
} from "@automovie/interface";

import type { AutoMovieRenderInspectionCamera } from "../../scene/AutoMovieRenderInspectionCamera";
import type { IPreparedCameraSubject } from "./IPreparedCameraSubject";
import { PREVIEW_RAY_TRIANGLE_BUDGET } from "./PREVIEW_RAY_TRIANGLE_BUDGET";
import { groupCameraOcclusions } from "./groupCameraOcclusions";
import { observeCameraSubject } from "./observeCameraSubject";

/** Sample the film clock and collect camera findings without a renderer. */
export async function precheckCamera(
  props: AutoMovieRenderInspectionCamera.IPrecheckOptions & {
    shots: readonly AutoMovieRenderInspectionCamera.IPrecheckShot[];
  },
): Promise<AutoMovieRenderInspectionCamera.IPrecheckResult> {
  const rate: number = props.rate ?? 2;
  const triangleBudget: number = props.triangleBudget ?? PREVIEW_RAY_TRIANGLE_BUDGET;
  if (rate <= 0 || triangleBudget <= 0)
    throw new RangeError("Camera sampling rate and triangle budget must be positive");
  const observations: AutoMovieRenderInspectionCamera.IPrecheckObservation[] = [];
  const errors: IAutoMovieCameraError[] = [];
  const warnings: IAutoMovieCameraError[] = [];
  for (const shot of props.shots) {
    const shotErrors: IAutoMovieCameraError[] = [];
    const count: number = Math.ceil((shot.to - shot.from) * rate);
    if (shot.from < 0 || count < 1 || !Number.isSafeInteger(count))
      throw new RangeError(`Camera pre-check cannot sample the interval of ${shot.id}`);
    for (let i: number = 0; i < count; ++i) {
      const filmTime: number = shot.from + i / rate;
      if (filmTime >= shot.to) break;
      const { scene, camera, targets }: AutoMovieRenderInspectionCamera.IPrecheckSample =
        await shot.sample(filmTime);
      if (targets.length === 0)
        warnings.push({
          domain: "camera", kind: "occlusion", severity: "warning", shot: shot.id,
          path: shot.id, value: 0, expected: "One or more declared focus targets",
          reason: "No target was available for this camera sample",
          fix: "Supply the active camera targets through the film's inspectionCamera reader",
          location: { filmTime },
        });
      else {
        scene.updateMatrixWorld();
        camera.updateWorldMatrix(true, false);
      }
      for (const requirement of targets) {
        const prepared: IPreparedCameraSubject = { readScreenBox: true, worldCurrent: true };
        const result: IAutoMovieCameraInspection.IResult = observeCameraSubject(
          { scene, camera, triangleBudget, ...requirement }, prepared,
        );
        const subject: string = requirement.path;
        const screenBox: IAutoMovieCameraError.IScreenBox | undefined = prepared.screenBox;
        const screen: Pick<IAutoMovieCameraError, "screenBox"> = screenBox === undefined ? {} : { screenBox };
        observations.push({ shot: shot.id, subject, filmTime, result, ...screen });
        if (result.occlusion.status === "witnesses") {
          const { blocked, clear, uncertain, blocker, blockerPath }: IAutoMovieCameraInspection.IWitnesses = result.occlusion.samples;
          if (blocked !== 0) {
            const sampled: number = blocked + clear + (uncertain ?? 0);
            const share: number = blocked / sampled;
            const allowed: number = requirement.maxOcclusionRatio ?? 0.5;
            // A sparse witness is actionable, and exact delivery pixels remain
            // the authority for the authored visibility limit.
            if (share > allowed)
              shotErrors.push({
                domain: "camera", kind: "occlusion", severity: "error",
                shot: shot.id, path: subject, value: share, expected: `At most ${allowed} blocked`,
                reason: `In ${shot.id}, ${blocked} of ${sampled} visibility witnesses meet a blocker${blockerPath ? ` such as ${blockerPath}` : ""}`,
                fix: "Move the camera or the blocking geometry to keep the subject visible",
                location: { subject, filmTime, ...(blocker === undefined ? {} : { point: blocker }) },
                ...(blockerPath === undefined ? {} : { blocker: blockerPath }),
                occludedShare: share, ...screen,
              });
          }
          if (uncertain !== undefined)
            warnings.push({
              domain: "camera", kind: "occlusion", severity: "warning", shot: shot.id,
              path: subject, value: uncertain, expected: "Known depth order for every subject ray",
              reason: `In ${shot.id}, ${uncertain} subject rays leave an intervening surface unmeasured`,
              fix: "Verify the rendered camera view against the unmeasured geometry",
              location: { subject, filmTime }, ...screen,
            });
        } else if (result.framing === "possible" || result.framing === "unavailable")
          warnings.push({
            domain: "camera", kind: "occlusion", severity: "warning", shot: shot.id,
            path: subject, value: result.occlusion.status, expected: "Visibility witnesses from the CPU check",
            reason: "The target or its occlusion could not be measured within the CPU check's coverage",
            fix: "Inspect the subject path and verify the delivery pixels if the view is supported only by the renderer",
            location: { subject, filmTime }, ...screen,
          });
        if (result.framing !== "possible" && result.framing !== "unavailable")
          warnings.push({
            domain: "camera", kind: "clipped", severity: "warning", shot: shot.id,
            path: subject, value: result.framing, expected: "Visible bounds within the delivery frame",
            reason: `The subject's projected bounds reach beyond the camera frame or clipping planes${screenBox === undefined ? "" : ` at ${JSON.stringify(screenBox)}`}`,
            fix: "Review the camera framing and the subject's intended headroom",
            location: { subject, filmTime }, ...screen,
          });
        if (result.framing === "possible" && screenBox !== undefined && requirement.minScreenHeight !== undefined) {
          const height: number = (screenBox.maxY - screenBox.minY) / 2;
          if (height < requirement.minScreenHeight)
            warnings.push({
              domain: "camera", kind: "scale", severity: "warning", shot: shot.id,
              path: subject, value: height,
              expected: `At least ${requirement.minScreenHeight} times the frame height`,
              reason: `The projected subject is smaller than the authored shot scale at ${JSON.stringify(screenBox)}`,
              fix: "Reframe closer or change the shot's required scale",
              location: { subject, filmTime }, ...screen,
            });
        }
      }
    }
    errors.push(...groupCameraOcclusions(shotErrors, shot.from, rate));
  }
  const data: AutoMovieRenderInspectionCamera.IPrecheckReport = { observations };
  return errors.length === 0 ? { success: true, data, warnings } : { success: false, data, errors, warnings };
}
