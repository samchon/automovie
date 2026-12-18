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

import { HABIT_ROWS } from "../../../internal/face-gestures/hand-to-face-rows/HABIT_ROWS";
import { PHOTOGRAPH_SITES } from "../../../internal/face-gestures/hand-to-face-rows/PHOTOGRAPH_SITES";
import { playFaceTask } from "../../../internal/face-gestures/playFaceTask";
import { AutoMovieMotionHumanEveryday } from "./AutoMovieMotionHumanEveryday";

/** Everyday action templates for bringing a hand or held prop to the face. */
export namespace AutoMovieMotionHumanFace {
  /**
   * Bring up the left wrist to read a watch and return the arm after the hold.
   *
   * @param context The occurrence and its entry posture.
   * @returns The glance with its `atWatch` event.
   */
  export function checkWatch(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return handToFace({
      ...context,
      params: {
        hand: "left",
        kind: { type: "row", row: HABIT_ROWS.checkWatch },
      },
    });
  }

  /**
   * Rub across the nose bridge twice before lowering the hand.
   *
   * @param context The occurrence and its entry posture.
   * @returns The rub with its `atEyes` event.
   */
  export function rubEyes(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return handToFace({
      ...context,
      params: { kind: { type: "row", row: HABIT_ROWS.rubEyes } },
    });
  }

  /**
   * Bring a hand, an implied tool or a held prop to the face for a daily task.
   *
   * Each row names its face region, its stroke and the event of its arrival.
   * `taskEnd` ends the strokes, and the hand starts back at `relax`.
   *
   * A free hand defaults to the performer's dominant side. A held prop stays in
   * its hand and presents its working site to the face.
   *
   * @param context The occurrence with its task, hold and optional prop.
   * @returns The task, with the row's arrival as its decisive event.
   */
  export function handToFace(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanHandToFace.IParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return playFaceTask(context);
  }

  /**
   * Raise a held or implied phone into reading position, then lower it.
   *
   * @param context The occurrence with the phone, acting hand and optional dwell.
   * @returns The reading task with `atSheet` at the viewing pose.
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
   * The camera's `screen` comes to the nose bridge with its lens on the framing
   * target, and the other hand takes its `support` end.
   *
   * @param context The held camera, framing target and optional dwell.
   * @returns The viewfinder task with `atViewfinder` at first arrival,
   *   `strokeStart` as the shutter is pressed after the support hand arrives and
   *   `strokeEnd` as its button comes back up.
   */
  export function photograph(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["photograph"]>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const {
      target,
      ...params
    }: IAutoMovieMotionHumanLexiconHabitParams["photograph"] = context.params;
    return handToFace({
      ...context,
      params: {
        ...params,
        kind: { type: "row", row: HABIT_ROWS.photograph },
        point: PHOTOGRAPH_SITES.point,
        other: PHOTOGRAPH_SITES.other,
        aim: { site: PHOTOGRAPH_SITES.lens, target },
      },
    });
  }

  /**
   * Declare a photograph's camera presentation to the grasp taken before it.
   *
   * The earlier `pickUp` then holds the camera by its `grip` so that the
   * `screen` can come to the face, the `lens` can aim at the framing target and
   * the other hand can take the `support` end.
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
   *
   * @param context The occurrence with the phone, acting hand and optional dwell.
   * @returns The presentation with `atCamera` at arrival.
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
   * The dwell varies from the Pennsylvania study's 1.6 s mean to the rounded
   * 2.1 s mean of the roll-your-own arm of NCT04844762.
   *
   * @param context The occurrence with a held cigarette or an implied prop.
   * @returns The task with `atMouth` before the dwell.
   * @see https://pmc.ncbi.nlm.nih.gov/articles/PMC6348467/
   * @see https://clinicaltrials.gov/study/NCT04844762?tab=results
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
   * The hand stops ahead of the lips and touches nothing.
   *
   * @param context The occurrence with the lighter or free hand and optional dwell.
   * @returns The approach and return with `atFlame` at arrival.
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
   * @returns The task with `atMouth` before its stroke.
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
   * @returns The task with `atFace` at arrival.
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
   * @returns The task with `atNose` at arrival.
   */
  export function blowNose(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["blowNose"]>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    const {
      head,
      ...params
    }: IAutoMovieMotionHumanLexiconHabitParams["blowNose"] = context.params;
    return handToFace({
      ...context,
      params: {
        ...params,
        kind: { type: "row", row: { ...HABIT_ROWS.blowNose, head } },
      },
    });
  }

  /**
   * Fan beside the face with six beats of a hand or held fan.
   *
   * A free hand waves. A held fan's working point moves outside the cheek.
   *
   * @param context The occurrence with one free hand or the held fan and its clearance.
   * @returns The wave, or the fan's task with `atFan` at arrival.
   */
  export function fanSelf(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["fanSelf"]>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    if ("prop" in context.params) {
      const { distance, ...held }: IAutoMovieMotionHumanFanSelfHeld =
        context.params;
      return handToFace({
        ...context,
        params: {
          ...held,
          kind: {
            type: "row",
            row: { ...HABIT_ROWS.fanSelf, outward: distance },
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
