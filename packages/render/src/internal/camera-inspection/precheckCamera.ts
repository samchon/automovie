import type {
  IAutoMovieCameraError,
  IAutoMovieCameraInspection,
  IAutoMovieResult,
} from "@automovie/interface";
import type { Object3D } from "three";

import type { AutoMovieRenderInspectionCamera } from "../../scene/inspection/AutoMovieRenderInspectionCamera";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { CAMERA_PRECHECK_RATE } from "./CAMERA_PRECHECK_RATE";
import type { ICameraRayScene } from "./ICameraRayScene";
import type { ICameraThreeRuntime } from "./ICameraThreeRuntime";
import type { ICameraWorldBoxEntry } from "./ICameraWorldBoxEntry";
import type { IGroupableCameraError } from "./IGroupableCameraError";
import type { IPreparedCameraSubject } from "./IPreparedCameraSubject";
import { STOCK_CAMERA_THREE } from "./STOCK_CAMERA_THREE";
import { distinctCameraRequirements } from "./distinctCameraRequirements";
import { groupCameraFindings } from "./groupCameraFindings";
import { observeCameraSubject } from "./observeCameraSubject";
import { prepareCameraRayScene } from "./prepareCameraRayScene";

/** Sample the film clock and collect camera findings without a renderer. */
export async function precheckCamera(
  props: AutoMovieRenderInspectionCamera.IPrecheckOptions & {
    shots: readonly AutoMovieRenderInspectionCamera.IPrecheckShot[];
  },
  worldCurrent: boolean = false,
): Promise<IAutoMovieResult<AutoMovieRenderInspectionCamera.IPrecheckReport, IAutoMovieCameraError>> {
  const rate: number = props.rate ?? CAMERA_PRECHECK_RATE;
  const triangleBudget: number = props.triangleBudget ??
    Number.MAX_SAFE_INTEGER;
  if (rate <= 0 || triangleBudget <= 0)
    throw new RangeError("Camera sampling rate and triangle budget must be positive");
  const occlusions: readonly AutoMovieRenderInspectionCamera.IPrecheckOcclusion[] =
    props.occlusions ?? [];
  const occlusionsBySubject: Map<
    string,
    AutoMovieRenderInspectionCamera.IPrecheckOcclusion[]
  > = new Map();
  for (const occlusion of occlusions) {
    const { subject, from, to, reason } = occlusion;
    if (
      subject.trim() === "" ||
      reason.trim() === "" ||
      from < 0 ||
      to < from
    )
      throw new RangeError(
        `Intended occlusion of "${subject}" needs a subject, a reason and an interval from zero with its end at or after its start`,
      );
    let list: AutoMovieRenderInspectionCamera.IPrecheckOcclusion[] | undefined =
      occlusionsBySubject.get(subject);
    if (list === undefined) {
      list = [];
      occlusionsBySubject.set(subject, list);
    }
    list.push(occlusion);
  }
  const observations: AutoMovieRenderInspectionCamera.IPrecheckObservation[] = [];
  const intended: AutoMovieRenderInspectionCamera.IPrecheckIntended[] = [];
  const errors: IAutoMovieCameraError[] = [];
  const warnings: IAutoMovieCameraError[] = [];
  // Separately installed copies have distinct stock methods and constructors.
  const peer: ICameraThreeRuntime | undefined = props.three;
  const three: readonly ICameraThreeRuntime[] = peer === undefined || STOCK_CAMERA_THREE.some(
    (runtime: ICameraThreeRuntime): boolean => runtime.Mesh === peer.Mesh,
  ) ? STOCK_CAMERA_THREE : [...STOCK_CAMERA_THREE, peer];
  for (const shot of props.shots) {
    const shotErrors: IGroupableCameraError[] = [];
    const shotWarnings: IGroupableCameraError[] = [];
    const unmeasured: Map<string, IAutoMovieCameraError> = new Map();
    const measured: Set<string> = new Set();
    const worldBoxes: Map<Object3D, ICameraWorldBoxEntry> = new Map();
    let absent: IAutoMovieCameraError | undefined;
    // The ends round apart by an ulp or two, which must not add a sample that
    // belongs to the next shot.
    const slack: number = 4 * Number.EPSILON * shot.to * rate;
    const count: number = shot.to > shot.from
      ? Math.max(1, Math.ceil((shot.to - shot.from) * rate - slack))
      : 0;
    if (shot.from < 0 || count < 1 || !Number.isSafeInteger(count))
      throw new RangeError(`Camera pre-check cannot sample the interval of ${shot.id}`);
    for (let i: number = 0; i < count; ++i) {
      const filmTime: number = shot.from + i / rate;
      if (filmTime >= shot.to) break;
      const { scene, camera, targets }: AutoMovieRenderInspectionCamera.IPrecheckSample =
        await shot.sample(filmTime);
      if (targets.length === 0) {
        const finding: IAutoMovieCameraError = {
          domain: "camera",
          kind: "occlusion",
          severity: "warning",
          shot: shot.id,
          path: shot.id,
          value: 0,
          expected: "One or more declared focus targets",
          reason: "",
          fix: "Supply the active camera targets through the film's inspectionCamera reader",
          location: { filmTime },
        };
        absent ??= finding;
        shotWarnings.push({
          ...finding,
          buildReason: (): string =>
            `No target was available for this camera sample in ${shot.id}`,
        });
        continue;
      }
      if (!worldCurrent) {
        scene.updateMatrixWorld();
        updateWorldPlacement(camera);
      }
      const cameraScene: ICameraRayScene = prepareCameraRayScene(
        scene,
        camera,
        three,
        worldBoxes,
      );
      for (const requirement of distinctCameraRequirements(targets)) {
        const prepared: IPreparedCameraSubject = {
          readScreenBox: true,
          worldCurrent: true,
          three,
          cameraScene,
        };
        const result: IAutoMovieCameraInspection.IResult = observeCameraSubject(
          { scene, camera, triangleBudget, ...requirement },
          prepared,
        );
        const subject: string = requirement.path;
        const screenBox: IAutoMovieCameraError.IScreenBox | undefined = prepared.screenBox;
        const screen: Pick<IAutoMovieCameraError, "screenBox"> = screenBox === undefined
          ? {}
          : { screenBox };
        observations.push({
          shot: shot.id,
          subject,
          filmTime,
          result,
          ...screen,
        });
        if (
          result.occlusion.status === "witnesses" ||
          result.occlusion.status === "not-applicable"
        )
          measured.add(subject);
        if (result.occlusion.status === "witnesses") {
          const { blocked, clear, uncertain, blocker, blockerPath }: IAutoMovieCameraInspection.IWitnesses = result.occlusion.samples;
          if (blocked !== 0) {
            const sampled: number = blocked + clear + (uncertain ?? 0);
            const share: number = blocked / sampled;
            const allowed: number | undefined = requirement.maxOcclusionRatio;
            // Without an authored limit only a wholly hidden target breaks the
            // requirement that the camera shows it.
            const breached: boolean = allowed === undefined
              ? blocked === sampled
              : share > allowed;
            // An occlusion the film means, over this target, time and blocker,
            // is reported as intended.
            const subjectOcclusions:
              | readonly AutoMovieRenderInspectionCamera.IPrecheckOcclusion[]
              | undefined = breached
              ? occlusionsBySubject.get(subject)
              : undefined;
            const meant: AutoMovieRenderInspectionCamera.IPrecheckOcclusion | undefined =
              subjectOcclusions?.find(
                (
                  occlusion: AutoMovieRenderInspectionCamera.IPrecheckOcclusion,
                ): boolean =>
                  occlusion.from <= filmTime &&
                  filmTime <= occlusion.to &&
                  (occlusion.blocker === undefined || occlusion.blocker === blockerPath),
              );
            if (meant !== undefined)
              intended.push({
                shot: shot.id, subject, filmTime, occludedShare: share,
                ...(blockerPath === undefined ? {} : { blocker: blockerPath }),
                reason: meant.reason,
              });
            // A sparse witness is actionable, and exact delivery pixels remain
            // the authority for the authored visibility limit.
            else if (breached)
              shotErrors.push({
                domain: "camera", kind: "occlusion", severity: "error",
                shot: shot.id, path: subject, value: share, expected: allowed === undefined ? "Some of the subject visible" : `At most ${allowed} blocked`,
                reason: "",
                buildReason: (): string =>
                  `In ${shot.id}, ${blocked} of ${sampled} visibility witnesses meet a blocker${blockerPath ? ` such as ${blockerPath}` : ""}`,
                fix: "Move the camera or the blocking geometry to keep the subject visible",
                location: { subject, filmTime, ...(blocker === undefined ? {} : { point: blocker }) },
                ...(blockerPath === undefined ? {} : { blocker: blockerPath }),
                occludedShare: share, ...screen,
              });
          }
          if (uncertain !== undefined)
            shotWarnings.push({
              domain: "camera", kind: "occlusion", severity: "warning", shot: shot.id,
              path: subject, value: uncertain, expected: "Known depth order for every subject ray",
              reason: "",
              buildReason: (): string =>
                `In ${shot.id}, ${uncertain} subject rays leave an intervening surface unmeasured`,
              fix: "Verify the rendered camera view against the unmeasured geometry",
              location: { subject, filmTime }, ...screen,
            });
        } else if (result.occlusion.status === "unmeasured") {
          const finding: IAutoMovieCameraError = {
            domain: "camera",
            kind: "occlusion",
            severity: "warning",
            shot: shot.id,
            path: subject,
            value: result.occlusion.status,
            expected: "Visibility witnesses from the CPU check",
            reason: "",
            fix: "Inspect the subject path and verify the delivery pixels if the view is supported only by the renderer",
            location: { subject, filmTime },
            ...screen,
          };
          if (!unmeasured.has(subject)) unmeasured.set(subject, finding);
          shotWarnings.push({
            ...finding,
            buildReason: (): string =>
              `In ${shot.id}, the CPU check could not measure the target or its occlusion`,
          });
        }
        if (result.framing !== "possible" && result.framing !== "unavailable")
          shotWarnings.push({
            domain: "camera", kind: "clipped", severity: "warning", shot: shot.id,
            path: subject, value: result.framing, expected: "Visible bounds within the delivery frame",
            reason: "",
            buildReason: (): string =>
              `In ${shot.id}, the projected bounds reach beyond the camera frame or clipping planes${screenBox === undefined ? "" : ` at ${JSON.stringify(screenBox)}`}`,
            fix: "Review the camera framing and the subject's intended headroom",
            location: { subject, filmTime }, ...screen,
          });
        if (result.framing === "possible" && screenBox !== undefined) {
          const margin: number = requirement.minScreenMargin ?? 0;
          if (margin < 0 || margin > 0.5)
            throw new RangeError(`Camera margin for ${subject} must be a frame fraction in [0, 0.5]`);
          const inset: number = (1 - Math.max(
            Math.abs(screenBox.minX), Math.abs(screenBox.maxX),
            Math.abs(screenBox.minY), Math.abs(screenBox.maxY),
          )) / 2;
          if (inset <= 0 || inset < margin)
            shotWarnings.push({
              domain: "camera", kind: "clipped", severity: "warning", shot: shot.id,
              path: subject, value: inset,
              expected: margin === 0 ? "Clearance from every frame edge" : `A frame margin of at least ${margin}`,
              reason: "",
              buildReason: (): string =>
                `In ${shot.id}, the projected subject has insufficient clearance from a frame edge at ${JSON.stringify(screenBox)}`,
              fix: "Review the camera framing and the subject's intended headroom",
              location: { subject, filmTime }, ...screen,
            });
          const height: number = (screenBox.maxY - screenBox.minY) / 2;
          if (
            requirement.minScreenHeight !== undefined &&
            height < requirement.minScreenHeight
          )
            shotWarnings.push({
              domain: "camera", kind: "scale", severity: "warning", shot: shot.id,
              path: subject, value: height,
              expected: `At least ${requirement.minScreenHeight} times the frame height`,
              reason: "",
              buildReason: (): string =>
                `In ${shot.id}, the projected subject is smaller than the authored shot scale at ${JSON.stringify(screenBox)}`,
              fix: "Reframe closer or change the shot's required scale",
              location: { subject, filmTime }, ...screen,
            });
        }
      }
    }
    errors.push(...groupCameraFindings(shotErrors, shot.from, rate));
    warnings.push(...groupCameraFindings(shotWarnings, shot.from, rate));
    if (measured.size === 0 && unmeasured.size === 0 && absent !== undefined)
      errors.push({ ...absent, severity: "error", reason: `No camera target could be found for ${shot.id}` });
    for (const [subject, finding] of unmeasured)
      if (!measured.has(subject))
        errors.push({
          ...finding, severity: "error",
          reason: `No camera sample could grade visibility for ${subject} in ${shot.id}`,
        });
  }
  const value: AutoMovieRenderInspectionCamera.IPrecheckReport = {
    observations,
    intended,
  };
  return errors.length === 0
    ? { success: true, value, warnings }
    : { success: false, value, errors, warnings };
}
