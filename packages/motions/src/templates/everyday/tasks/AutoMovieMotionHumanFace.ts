import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFanSelfHeld,
  IAutoMovieMotionHumanHandToFace,
  IAutoMovieMotionHumanLexiconHabitParams,
  IAutoMovieMotionHumanPlaying,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import { checkWatch as prepareCheckWatch } from "../../../internal/face-gestures/checkWatch";
import { compileFaceGesture } from "../../../internal/face-gestures/compileFaceGesture";
import { HABIT_ROWS } from "../../../internal/face-gestures/hand-to-face-rows/HABIT_ROWS";
import { PHOTOGRAPH_SITES } from "../../../internal/face-gestures/hand-to-face-rows/PHOTOGRAPH_SITES";
import { prepareRubEyes } from "../../../internal/face-gestures/prepareRubEyes";
import { projectFaceTask } from "../../../internal/face-gestures/projectFaceTask";
import { handToFace as faceTask } from "../../../internal/held-prop/handToFace";
import { admitHumanNumericRange } from "../../../internal/human-refusal-diagnostics/admitHumanNumericRange";
import { AutoMovieMotionHumanEveryday } from "./AutoMovieMotionHumanEveryday";

/** Everyday action templates for bringing a hand or held prop to the face. */
export namespace AutoMovieMotionHumanFace {
  /**
   * Bring up the left wrist to read a watch and return the arm after the hold.
   *
   * @param context The occurrence and its entry posture.
   * @returns The prepared glance with its `atWatch` event.
   */
  export function checkWatch(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareCheckWatch(context);
  }

  /**
   * Rub across the nose bridge twice before lowering the hand.
   *
   * @param context The occurrence and its entry posture.
   * @returns The prepared fingertip approach, repetitions and release.
   */
  export function rubEyes(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareRubEyes(context);
  }

  /**
   * Bring a hand, an implied tool, or a held prop to the face for a daily task.
   *
   * Each row fixes its face region and stroke. The named arrival and
   * `contact` occur at `ready`, and `taskEnd` occurs at `strokeEnd`.
   * `release` marks the return and the outgoing cuts open at `relax`.
   *
   * A free hand defaults to the performer's dominant side. A held prop
   * keeps its existing custody and presents its working site to the face.
   *
   * @param context The occurrence and its authored task and hold.
   * @returns The prepared task, with the row's named contact as decisive.
   * @throws {Error} For an unavailable hand, an
   *   unsupported grip or working point, or an infeasible reach.
   * @mechanics delegated
   */
  export function handToFace(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHandToFace.IParams>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
    return compileFaceGesture(context, faceTask.plan(context), {
      family: faceTask.name,
      project: projectFaceTask,
    });
  }

  /**
   * Raise a held or implied phone into reading position, then lower it.
   *
   * @param context The occurrence with the phone, acting hand and optional dwell.
   * @returns The reading task with `atSheet` at the viewing pose.
   * @mechanics delegated
   */
  export function checkPhone(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["checkPhone"]>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return handToFace({
      ...context,
      params: { point: "screen", ...context.params, kind: "read" },
    });
  }

  /**
   * Bring a held camera to the viewfinder and steady its second handle.
   *
   * Take the camera by `grip`, with `screen` presented across the nose bridge.
   * The camera turns its lens to the authored framing target on entry.
   *
   * @param context The held camera, framing target and optional dwell.
   * @returns The viewfinder task with `atViewfinder` at first arrival, `stroke`
   *   as the shutter is pressed after the support hand arrives and `strokeEnd`
   *   as its button comes back up.
   * @mechanics delegated
   */
  export function photograph(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["photograph"]>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { target, ...params } = context.params;
    return handToFace({
      ...context,
      params: {
        ...params,
        kind: { type: "row", row: HABIT_ROWS.photograph },
        point: PHOTOGRAPH_SITES.point,
        grasp: { handle: PHOTOGRAPH_SITES.handle, line: PHOTOGRAPH_SITES.line },
        other: PHOTOGRAPH_SITES.other,
        aim: { site: PHOTOGRAPH_SITES.lens, target },
      },
    });
  }

  /**
   * Declare a photograph's camera presentation to the grasp taken before it.
   *
   * The earlier `pickUp` reads the held `grip`, the `screen` brought to the
   * face, the `lens` aimed at the framing target and the `support` end before
   * it chooses how to hold the camera. Nothing is read or fitted here.
   *
   * @param params The held camera, framing target and optional hand and dwell.
   * @returns The playing with its presentation.
   */
  export function photographPlaying(
    params: IAutoMovieMotionHumanLexiconHabitParams["photograph"],
  ): IAutoMovieMotionHumanPlaying<IAutoMovieMotionHumanLexiconHabitParams["photograph"]> {
    return {
      name: "photograph",
      template: photograph,
      params,
      presentation: {
        prop: params.prop,
        ...(params.hand === undefined ? {} : { side: params.hand }),
        handle: PHOTOGRAPH_SITES.handle,
        point: PHOTOGRAPH_SITES.point,
        aim: { site: PHOTOGRAPH_SITES.lens, target: params.target },
        other: PHOTOGRAPH_SITES.other,
      },
    };
  }

  /**
   * Present a held or implied phone at eye level for a selfie.
   *
   * The screen faces the performer at the acting arm's length.
   * `atCamera` marks arrival.
   *
   * @param context The occurrence with the phone, acting hand and optional dwell.
   * @returns The prepared camera presentation and return.
   * @mechanics delegated
   */
  export function selfie(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["selfie"]>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return handToFace({
      ...context,
      params: {
        ...context.params,
        kind: { type: "row", row: HABIT_ROWS.selfie },
      },
    });
  }

  /**
   * Bring the cigarette's mouthpiece to the lips, then return the hand.
   *
   * The seeded dwell ranges from the Pennsylvania study's 1.6 s mean to the
   * rounded 2.1 s mean of the roll-your-own arm of NCT04844762.
   *
   * @param context The occurrence with a held cigarette or an implied prop.
   * @returns The task with a fixed `atMouth` cue preceding the dwell.
   * @see https://pmc.ncbi.nlm.nih.gov/articles/PMC6348467/
   * @see https://clinicaltrials.gov/study/NCT04844762?tab=results
   * @mechanics delegated
   */
  export function smoke(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["smoke"]>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return handToFace({
      ...context,
      params: {
        ...context.params,
        kind: { type: "row", row: HABIT_ROWS.smoke },
        hold: {
          type: "range",
          between: { minimumDuration: 1.6, maximumDuration: 2.1 },
        },
      },
    });
  }

  /**
   * Bring a held or implied lighter toward the end of an implied cigarette.
   *
   * `atFlame` is a staging cue at the point ahead of the lips. It carries no
   * body contact and no change to the prop.
   *
   * @param context The occurrence with the lighter or free hand and optional dwell.
   * @returns The prepared approach and return.
   * @mechanics delegated
   */
  export function lightCigarette(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["lightCigarette"]>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return handToFace({
      ...context,
      params: {
        ...context.params,
        kind: { type: "row", row: HABIT_ROWS.lightCigarette },
      },
    });
  }

  /**
   * Draw a held lipstick's working point or an implied tip across the lips.
   *
   * @param context The occurrence with the acting hand and optional prop.
   * @returns The task with the `atMouth` cue followed by its stroke.
   * @mechanics delegated
   */
  export function applyLipstick(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["applyLipstick"]>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return handToFace({
      ...context,
      params: {
        ...context.params,
        kind: { type: "row", row: HABIT_ROWS.applyLipstick },
      },
    });
  }

  /**
   * Stroke both cheeks twice with open palms.
   *
   * @param context The occurrence with two free hands.
   * @returns The paired contact task with `atFace` at arrival.
   * @mechanics delegated
   */
  export function applyCream(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["applyCream"]>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return handToFace({
      ...context,
      params: {
        ...context.params,
        kind: { type: "row", row: HABIT_ROWS.applyCream },
      },
    });
  }

  /**
   * Bow the head to meet a tissue or a miming palm, then lower the hand.
   *
   * @param context The acting hand, authored bow and optional held tissue.
   * @returns The task with `atNose` marking arrival.
   * @mechanics delegated
   */
  export function blowNose(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["blowNose"]>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const { head, ...params } = context.params;
    const bow = admitHumanNumericRange("head", head, {
      kind: "range",
      minimum: 0,
      maximum: Number.MAX_VALUE,
      open: "minimum",
      unit: "deg",
    });
    if (!bow.success) return bow;
    return handToFace({
      ...context,
      params: {
        ...params,
        kind: {
          type: "row",
          row: {
            ...HABIT_ROWS.blowNose,
            head: bow.value,
          },
        },
      },
    });
  }

  /**
   * Fan beside the face with six beats of a hand or held fan.
   *
   * A free hand uses the wave stroke. A held fan's authored working point
   * moves outside the cheek and remains in its entry grip.
   *
   * @param context The occurrence with one free hand or the held fan and its clearance.
   * @returns The prepared gesture or prop stroke.
   * @throws {Error} For nonpositive clearance, an unheld fan or an infeasible arm fit.
   * @mechanics delegated
   */
  export function fanSelf(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["fanSelf"]>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    if ("prop" in context.params) {
      const { distance, ...held }: IAutoMovieMotionHumanFanSelfHeld = context.params;
      const clearance = admitHumanNumericRange("distance", distance, {
        kind: "range",
        minimum: 0,
        maximum: Number.MAX_VALUE,
        open: "minimum",
        unit: "m",
      });
      if (!clearance.success) return clearance;
      const outward = clearance.value;
      return handToFace({
        ...context,
        params: {
          ...held,
          kind: {
            type: "row",
            row: {
              region: "cheekRight",
              outward,
              effector: { surface: "grip", shape: "relaxed" },
              kind: "rub",
              count: 6,
              hold: 0,
              tangent: "up",
              head: 0,
              at: "atFan",
            },
          },
        },
      });
    }
    return AutoMovieMotionHumanEveryday.gesture({
      ...context,
      params: { ...context.params, kind: "wave", count: 6 },
    });
  }
}
