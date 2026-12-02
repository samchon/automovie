import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPlayback,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSwimStroke,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { prepareHumanTrunkRegion } from "../../compose/internal/solveHumanTrunkRegion";
import { ExerciseKey } from "../../exercise/internal/ExerciseKey";
import { prepareExerciseKeyBlend } from "../../exercise/internal/prepareExerciseKeyBlend";
import { HumanPreparedPlayback } from "../../perform/internal/HumanPreparedPlayback";
import { prepareHumanFramePoint } from "../../posture/internal/humanFramePoint";
import {
  BUTTERFLY_CUES,
  butterflyPeriod,
  butterflyStroke,
} from "./SwimButterfly";

/*
 * The swimming strokes written as keyed postures on the water plane : the
 * breaststroke, backstroke, butterfly and floating on the back.
 *
 * The hip joints travel half a chest's depth under the declared plane through
 * the stroke's joint-space keys. Surface backstroke and floating use a
 * shallower pin when the mouth needs air. Breaststroke travels face down.
 * Backstroke travels head first with the face up (U.S. Masters Swimming,
 * Backstroke Body Position and Rotation,
 * https://www.usms.org/fitness-and-training/guides/backstroke/body-position).
 *
 * - Breaststroke: glide (arms ahead, legs long), pull (the arms swept out and
 *   back to the shoulders' line with the head lifted to breathe), recovery (the
 *   hands under the chin, the heels drawn to the seat), kick (the arms shot
 *   ahead as the legs whip out and close). The order and the one breath a
 *   stroke are the stroke's rule (World Aquatics, Swimming Rules, the
 *   breaststroke: one arm stroke and one leg kick a cycle, in that order); the
 *   angles and the times are provisional.
 * - Backstroke: the arms alternate half a cycle apart, each recovering straight
 *   over the water and pulling out to the side and down to the hip, with one
 *   leg beat an arm (provisional; a six-beat kick is not written).
 * - Floating: one posture held, the arms and the legs a little apart.
 * - Butterfly: a bilateral arm cycle with two leg undulations at V50.
 *
 * Events: `stroke{i}` at each cycle's start, and `relax`.
 *
 * First pass: no body roll in the backstroke, no glide speed
 * that falls between kicks (the hips travel at a constant speed), no start,
 * turn or finish, and the mouth's clearance for the breaststroke's breath is
 * the key's head lift, not solved against the plane.
 */
export namespace SwimStroke {
  const KEY_SECONDS: Readonly<
    Record<
      Exclude<IAutoMovieMotionHumanSwimStroke.Name, "butterfly">,
      readonly number[]
    >
  > = {
    breaststroke: [0.4, 0.35, 0.3, 0.3],
    backstroke: [0.35, 0.35, 0.35, 0.35],
    float: [2],
  };

  /** The seconds of a cycle at the supplied tempo, independent of the body. */
  export function period(
    stroke: IAutoMovieMotionHumanSwimStroke.Name,
    tempo: number,
  ): number {
    if (stroke === "butterfly") return butterflyPeriod(tempo);
    return KEY_SECONDS[stroke].reduce(
      (sum, seconds) => sum + seconds * tempo,
      0,
    );
  }

  /**
   * Read the keyed strokes for this body.
   *
   * @param body The body whose proportions set the joint-space keys.
   * @returns The keyed strokes, with angles in degrees, intervals in seconds
   *   and speeds in metres per second.
   */
  export function strokes(
    body: IAutoMovieMotionHumanBody,
  ): Readonly<
    Record<
      IAutoMovieMotionHumanSwimStroke.Name,
      IAutoMovieMotionHumanSwimStroke.IStroke
    >
  > {
    const key: ReturnType<typeof ExerciseKey.prepareFrom> =
      ExerciseKey.prepareFrom(body);
    return {
      breaststroke: keyed(key, "breaststroke"),
      backstroke: keyed(key, "backstroke"),
      butterfly: butterflyStroke(body, key),
      float: keyed(key, "float"),
    };
  }
  /**
   * Plan a keyed surface stroke on a water plane.
   *
   * @param props The body, entry posture, stroke, water height in world metres,
   *   cycle count and seconds multiplier. Set `stationary` to keep the hips at
   *   the entry's horizontal position.
   * @param supineClearance Minimum mouth height above the surface in metres for
   *   backstroke or floating. Omit it when a buoyancy model sets trim.
   * @returns The pose reader, `stroke` cues numbered from one, and `relax`. The
   *   keys take the given tempo, with no additional skill or seed draw.
   */
  export function plan(
    props: IAutoMovieMotionHumanSwimStroke.IPlanProps,
    supineClearance?: number,
  ): IAutoMovieMotionHumanActionPlan {
    const seconds: number = period(props.stroke, props.tempo);
    const key: ReturnType<typeof ExerciseKey.prepareFrom> =
      ExerciseKey.prepareFrom(props.body);
    const stroke: IAutoMovieMotionHumanSwimStroke.IStroke =
      props.stroke === "butterfly"
        ? butterflyStroke(props.body, key)
        : keyed(key, props.stroke);
    // The cycle as a curve over its period: the keys in the order they are
    // reached (key 0 last), each reached at the time its span ends, by a blend
    // from the key before it.
    const reached: number[] = [];
    const progress: ((t: number) => number)[] = [];
    const blends: ((ratio: number) => IAutoMovieMotionHumanExerciseKey.IKey)[] =
      [];
    let end: number = 0;
    for (let k: number = 1; k <= stroke.keys.length; k++) {
      const index: number = k % stroke.keys.length;
      const span: number = stroke.keys[index]![1] * props.tempo;
      progress.push(
        span > 0
          ? AutoMovieMotionHumanPhases.prepareProgress({ from: 0, to: span })
          : () => 1,
      );
      end += span;
      reached.push(end);
      blends.push(
        prepareExerciseKeyBlend(
          stroke.keys[
            (index + stroke.keys.length - 1) % stroke.keys.length
          ]![0],
          stroke.keys[index]![0],
        ),
      );
    }
    const duration: number = props.cycles * seconds;
    const along: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: { x: 0, y: 0, z: 0 },
      yaw: props.entry.yaw,
    })({ x: 0, y: 0, z: stroke.supine ? -1 : 1 });
    const usualDepth: number = props.body.measure.chestDepth / 2;
    const pin: ReturnType<typeof ExerciseKey.preparePinned> =
      ExerciseKey.preparePinned(props.body, props.entry.yaw, HIPS, HIPS);
    let depth: number = usualDepth;
    if (stroke.supine && supineClearance !== undefined) {
      // Head and hip heights relative to the pin stay fixed across these keys.
      const level: IAutoMovieMotionHumanPosture = pin(stroke.keys[0]![0], {
        x: 0,
        y: 0,
        z: 0,
      });
      const mouth: number = prepareHumanTrunkRegion({
        body: props.body,
        region: "mouth",
      })(level).point.y;
      depth = Math.min(usualDepth, mouth - supineClearance);
    }

    // The stroke's tempo stretches its keys, so it stretches the glide the
    // keys drive as well: the hips cover a cycle's distance in its time, as
    // the crawl's do (`swim`).
    const speed: number =
      props.stationary === true ? 0 : stroke.speed / props.tempo;
    const events: IAutoMovieMotionEvent[] = [];
    for (let i: number = 0; i < props.cycles; i++) {
      const opening: number = i * seconds;
      events.push({ name: `stroke${i + 1}`, ratio: opening / duration });
      if (props.stroke === "butterfly")
        for (const { name, time } of BUTTERFLY_CUES)
          events.push({
            name: `${name}${i + 1}`,
            ratio: (opening + time) / duration,
          });
    }
    events.push({ name: "relax", ratio: 1 });
    const stepAt: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        reached.length,
        (index: number): number => reached[index]!,
      );
    /*
     * The actual time determines both the cyclic shape and the moving pin.
     */
    const posture: IAutoMovieMotionHumanActionPlan["posture"] = (
      t: number,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture => {
      t = Math.min(duration, Math.max(0, t));
      let within: number = t - Math.floor(t / seconds) * seconds;
      if (t >= duration) within = 0;

      // The key being reached and how far: key 0 is reached last.
      const step: number = Math.min(reached.length - 1, stepAt(within));
      const place: number = within - (step === 0 ? 0 : reached[step - 1]!);
      const ratio: number = progress[step]!(place);
      return pin(
        blends[step]!(ratio),
        {
          x: props.entry.root.x + along.x * speed * t,
          y: props.water - depth,
          z: props.entry.root.z + along.z * speed * t,
        },
        projection,
      );
    };
    const result: IAutoMovieMotionHumanActionPlan = {
      end: duration,
      events,
      contacts: [],
      posture,
    };

    // Cycle selection uses the exact local second, including the final return
    // to the first key. Playback retains the one period already owned here.
    HumanPreparedPlayback.attach(result, props.body, {
      mode: "posture",
      phases: [
        {
          start: 0,
          end: duration,
          sample: (t, projection): IAutoMovieMotionHumanPlayback.ISample => ({
            posture: posture(t, projection),
          }),
        },
      ],
    });
    return result;
  }

  /*
   * The hip joints, which the plane carries: two distinct bones, so the list
   * needs no dedupe. The pin mean reads only the two hip origins after full
   * canonical admission.
   */
  const HIPS: readonly AutoMovieHumanoidBone[] = [
    "leftUpperLeg",
    "rightUpperLeg",
  ];

  /*
   * A backstroke key: one arm's shoulder flexion and abduction, the other's,
   * and which leg is up.
   */
  function back(
    key: ReturnType<typeof ExerciseKey.prepareFrom>,
    right: readonly [number, number],
    left: readonly [number, number],
    kick: number,
  ): IAutoMovieMotionHumanExerciseKey.IKey {
    return key(
      { pitch: -90, neck: 10 },
      { ankle: -40, elbow: 5 },
      { shoulder: left[0], raise: left[1], hip: 10 * kick, knee: 10 },
      { shoulder: right[0], raise: right[1], hip: -10 * kick, knee: 10 },
    );
  }

  /*
   * Build only the selected stroke's keys; the public table requests each row
   * explicitly.
   */
  function keyed(
    key: ReturnType<typeof ExerciseKey.prepareFrom>,
    name: Exclude<IAutoMovieMotionHumanSwimStroke.Name, "butterfly">,
  ): IAutoMovieMotionHumanSwimStroke.IStroke {
    const seconds: readonly number[] = KEY_SECONDS[name];
    if (name === "breaststroke")
      return {
        supine: false,
        speed: 0.9,
        keys: [
          [
            key(
              { pitch: 90, neck: -10 },
              { ankle: -40, shoulder: 175, raise: 0, elbow: 3 },
            ),
            seconds[0]!,
          ],
          [
            key(
              { pitch: 82, neck: -35 },
              { ankle: -40, shoulder: 95, raise: 70, elbow: 70 },
            ),
            seconds[1]!,
          ],
          [
            key(
              { pitch: 84, neck: -25 },
              {
                hip: 45,
                spread: 20,
                knee: 115,
                ankle: 15,
                shoulder: 60,
                raise: 10,
                elbow: 140,
              },
            ),
            seconds[2]!,
          ],
          [
            key(
              { pitch: 90, neck: -10 },
              {
                hip: 15,
                spread: 30,
                knee: 30,
                ankle: 10,
                shoulder: 165,
                raise: 0,
                elbow: 10,
              },
            ),
            seconds[3]!,
          ],
        ],
      };
    if (name === "backstroke")
      return {
        supine: true,
        speed: 1,
        keys: [
          [back(key, [178, 5], [0, 5], 1), seconds[0]!],
          [back(key, [20, 85], [90, 5], -1), seconds[1]!],
          [back(key, [0, 5], [178, 5], 1), seconds[2]!],
          [back(key, [90, 5], [20, 85], -1), seconds[3]!],
        ],
      };
    return {
      supine: true,
      speed: 0,
      keys: [
        [
          key(
            { pitch: -90, neck: 5 },
            { spread: 15, ankle: -30, raise: 70, elbow: 10 },
          ),
          seconds[0]!,
        ],
      ],
    };
  }
}
