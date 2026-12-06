import type {
  AutoMovieHumanLimb,
  AutoMovieMotionHumanChannel,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { humanCarriedGoal } from "../../assisted-transitions/humanCarriedGoal";
import { prepareRefitHumanPosture } from "../../body-kinematics/prepareRefitHumanPosture";
import { SIDES } from "../../bone-symmetry/SIDES";
import { preparePosedHumanFrame } from "../../frame-composition/preparePosedHumanFrame";
import { prepareBearingFootPlants } from "../../group-contact/prepareBearingFootPlants";
import type { IPreparedPostureClosed } from "../../prepared-track-sampling/IPreparedPostureClosed";
import { preparePlantPreparedPosture } from "../../prepared-track-sampling/preparePlantPreparedPosture";
import { prepareBearPreparedToes } from "../../stair-contact/prepareBearPreparedToes";
import { ARM } from "./ARM";
import type { Build } from "./Build";
import type { CarryAdmission } from "./CarryAdmission";
import type { Evaluate } from "./Evaluate";
import type { IBuilt } from "./IBuilt";
import type { IDisplay } from "./IDisplay";
import type { IDisplayOverlay } from "./IDisplayOverlay";
import type { IDisplaySource } from "./IDisplaySource";
import type { ILaid } from "./ILaid";
import type { IPlacedOverlay } from "./IPlacedOverlay";
import type { ISegment } from "./ISegment";
import { continued } from "./continued";
import { none } from "./none";
import { omitted } from "./omitted";
import { placedAt } from "./placedAt";
import { plantedOf } from "./plantedOf";
import { prepareBuild } from "./prepareBuild";
import { prepareCarryAdmission } from "./prepareCarryAdmission";
import { prepareEvaluation } from "./prepareEvaluation";
import { prepareIndependentBuild } from "./prepareIndependentBuild";
import { prepareOverlay } from "./prepareOverlay";
import { preparePlaced } from "./preparePlaced";
import { written } from "./written";

/**
 * The display of an action on one body, staged as its inputs become known.
 *
 * The body's own preparation reads the person and the action as placed: its
 * overlays bound to the body, its limb fits, carry admission, clamp and plant,
 * and the foot plants a transition offset needs. Whether the action enters by
 * an offset is fixed when it is placed by its transition's kind and blend; a
 * later transition replaces only the offset itself.
 *
 * The tracks come next, since a placement installed after the action is first
 * shown replaces them: the evaluation, the overlay branches over it, and the
 * placed writers. The transition and the anchors come last and prepare
 * nothing.
 */
export function prepareDisplay(
  {
    person,
    segment,
    source,
    layers,
    overlays: placedOverlays,
    borne,
    beneath,
    unladen,
  }: IDisplaySource,
  body: IAutoMovieMotionHumanBody,
): (
  base: IAutoMovieMotionHumanPreparedPart,
  motion: IAutoMovieMotionHumanPrepared,
  tracks: readonly IAutoMovieMotionHumanPreparedTrack[],
) => (
  transition: ISegment["transition"],
  anchors: ISegment["anchors"],
) => Pick<IAutoMovieMotionHumanComposed, "read" | "leaf" | "own"> {
  const overlays: readonly IDisplayOverlay[] = placedOverlays.map(
    (prior: IPlacedOverlay): IDisplayOverlay => ({
      ...prior,
      build: prepareOverlay(person, body, prior),
    }),
  );
  const refit: ReturnType<typeof prepareRefitHumanPosture> =
    prepareRefitHumanPosture(body, { ownedPairJoints: true });
  const { single }: ReturnType<typeof prepareRefitHumanPosture> = refit;
  const admitCarry: CarryAdmission = prepareCarryAdmission(body, person.holds);
  const posed: ReturnType<typeof preparePosedHumanFrame> =
    preparePosedHumanFrame(body);
  const bear: ReturnType<typeof prepareBearPreparedToes> =
    prepareBearPreparedToes(body);
  const plant: ReturnType<typeof preparePlantPreparedPosture> =
    preparePlantPreparedPosture(body, refit);
  const holding: boolean = person.holds.length !== 0;
  const unoverlaid: boolean = person.overlays.length === 0;
  const { stops, transition: placedTransition }: ISegment = segment;
  const bearing: ReturnType<typeof prepareBearingFootPlants> =
    placedTransition === undefined ||
    placedTransition.kind === "redirect" ||
    placedTransition.offset === undefined
      ? undefined
      : prepareBearingFootPlants(body, segment.motion, segment.offset);

  return (base, motion, tracks) => {
    const evaluate: Evaluate = prepareEvaluation(
      source,
      body,
      motion,
      beneath,
    );
    const display: IDisplay = {
      source,
      holding,
      body,
      base,
      layers,
      end: motion.end,
      overlays,
      single,
      admitCarry,
      evaluate,
      posed,
      beneath,
    };
    const build: Build =
      prepareIndependentBuild(display) ?? prepareBuild(display, 0, []);
    const slots: number = base.tracks.reduce(
      (count, track): number => count + Number(track.type === "posture"),
      0,
    );
    const write: ReturnType<typeof preparePlaced> = preparePlaced(
      segment,
      tracks,
      body,
    );

    return (transition, anchors) => {
      const offset: IAutoMovieMotionHumanSegment.ITransition["offset"] =
        transition?.kind === "redirect" ? undefined : transition?.offset;
      const readFootPlant: ReturnType<typeof prepareBearingFootPlants> =
        offset === undefined ? undefined : bearing;

      // The pose under the overlays and the carried holds, its open contacts
      // placed.
      function laid(
        t: number,
        near: IAutoMovieMotionHumanComposed.INear | undefined,
        entering: number | undefined,
      ): ILaid {
        const carried: readonly IAutoMovieMotionHumanSegment.IHeld[] = borne(t);
        const built: IBuilt = build(
          t,
          carried,
          near,
          entering,
          near === undefined ? anchors?.(t) : undefined,
        );
        if (none(built.contacts))
          return { ...built, carried, contact: undefined };
        const fitted: IAutoMovieMotionHumanResolveHumanPosture.ISeeded = refit(
          posed(built.posture),
          built.contacts,
          near === undefined ? {} : continued(near.fits.contact, near.tolerance),
        );
        return {
          ...built,
          carried,
          posture: written(built.posture, fitted.pose),
          contact: fitted.seeds,
        };
      }
      return {
        own: (
          t: number,
          channels?: readonly AutoMovieMotionHumanChannel[],
        ): IAutoMovieMotionHumanPosture =>
          evaluate(t, channels, undefined).posture,
        leaf: (
          t: number,
          near?: IAutoMovieMotionHumanComposed.INear,
        ): IAutoMovieMotionHumanComposed.IShown => {
          const { posture, fits, contact }: ILaid = laid(t, near, undefined);
          return { posture, fits: { ...fits, contact } };
        },
        read: (
          t: number,
          channels?: readonly AutoMovieMotionHumanChannel[],
          near?: IAutoMovieMotionHumanComposed.INear,
          entering?: number,
        ): IAutoMovieMotionHumanComposed.IShown => {
          const moved: boolean =
            offset !== undefined && t - transition!.cut < transition!.duration;
          // A read of the root alone, with nothing laid on the action, evaluates
          // it alone. A placed writer can replace the root on the completed
          // pose.
          if (
            channels !== undefined &&
            channels.every(
              (channel: AutoMovieMotionHumanChannel): boolean =>
                channel === "root",
            ) &&
            !moved &&
            unladen &&
            write === undefined
          ) {
            const { posture } = evaluate(t, channels, undefined);
            return { posture, fits: { leaf: [], carried: {} } };
          }
          const built: ILaid = laid(t, near, entering);
          const { carried, contacts } = built;
          let { posture } = built;

          // The fits of the goals displayed, which a later stage's limb is
          // placed at: never swept or refined afresh, so every reader of the
          // second reads one placement. A read that continues another second
          // continues that.
          const own: readonly IPreparedPostureClosed[] = built.closed.filter(
            ({ slot }: IPreparedPostureClosed): boolean => slot < slots,
          );
          const shown: Partial<
            Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed | null>
          > = {};
          for (const closed of built.closed) Object.assign(shown, closed.seeds);

          // A carried hand no overlay drives keeps its goal as a planted one,
          // so the transition's offset never moves what it holds.
          const extra: IAutoMovieMotionHumanPosture["limbs"] = { ...contacts };
          for (const held of carried) {
            if (
              held.carry === undefined ||
              overlays.some(
                ({ drives, runs }: IDisplayOverlay): boolean =>
                  drives[held.side] && runs(t, entering),
              )
            )
              continue;
            extra[ARM[held.side]] = humanCarriedGoal(held.carry);
          }

          // A stopped weapon's limb holds its contact.
          const stopped: Partial<
            Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed | null>
          > = {};
          for (const stop of stops) {
            if (t <= stop.time) continue;
            extra[stop.limb] = stop.goal;
            const fitted: IAutoMovieSeededChainFit = single[stop.limb](
              posed(posture),
              stop.goal,
              SIDES,
              undefined,
              near === undefined
                ? placedAt(shown, stop.limb)
                : continued(near.fits.stop, near.tolerance)[stop.limb],
            );
            stopped[stop.limb] = fitted.seed;
            posture = written(posture, fitted.pose);
          }
          const plants: IAutoMovieMotionHumanPosture["limbs"] = {
            ...plantedOf(own),
            ...extra,
          };
          if (moved) {
            const before: IAutoMoviePose = posed(posture);
            if (readFootPlant !== undefined)
              for (const side of SIDES) {
                const limb = `${side}Leg` as const;
                if (
                  plants[limb] !== undefined ||
                  overlays.some(
                    ({ overlay, runs }: IDisplayOverlay): boolean =>
                      overlay.channels.includes(limb) && runs(t, entering),
                  )
                )
                  continue;
                const goal: IAutoMovieHumanLimbGoal | undefined = readFootPlant(
                  side,
                  t,
                  before,
                  posture,
                );
                if (goal !== undefined) {
                  extra[limb] = goal;
                  plants[limb] = goal;
                }
              }
            // The offset pose is clamped first and the planted limbs placed
            // last, so no later step moves a plant.
            posture = plant(
              bear(
                plants,
                posture,
                written(
                  posture,
                  offset!(Math.max(0, t - transition!.cut), before),
                ),
              ),
              [],
              false,
            ).posture;
          }
          const from: Pick<IPreparedPostureClosed, "near"> =
            near === undefined
              ? {}
              : { near: continued(near.fits.planted, near.tolerance) };
          const whole: boolean = own.every(
            ({ weight }: IPreparedPostureClosed): boolean => weight === 1,
          );
          const added: boolean = !none(extra);
          const bare: boolean = own.every(
            (closed: IPreparedPostureClosed): boolean => closed.bare,
          );
          const last: ReturnType<typeof plant> = plant(
            posture,
            whole
              ? [
                  {
                    slot: 0,
                    goals: {},
                    plants,
                    seeds: shown,
                    bare,
                    weight: 1,
                    ...from,
                  },
                ]
              : [
                  ...own.map(
                    (closed: IPreparedPostureClosed): IPreparedPostureClosed => ({
                      ...closed,
                      plants: omitted(closed.plants, extra),
                      ...from,
                    }),
                  ),
                  {
                    slot: 0,
                    goals: {},
                    plants: extra,
                    seeds: shown,
                    bare,
                    weight: 1,
                    ...from,
                  },
                ],
            unoverlaid && carried.length === 0 && !added && !moved,
          );
          return {
            posture: write?.(t, last.posture) ?? last.posture,
            fits: {
              ...built.fits,
              contact: built.contact,
              stop: stopped,
              planted: last.seeds,
            },
          };
        },
      };
    };
  };
}
