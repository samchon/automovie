import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAquaticCrew,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBaseSwum,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieScheduleCue,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAquaticCrew,
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCut,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanPhases,
} from "../authoring";
import { AutoMovieMotionHumanRefusal } from "../law";
import { AutoMovieMotionHumanCue } from "../perform";

/** Aquatic action templates on a declared water plane. */
export namespace AutoMovieMotionHumanAquatic {
  /** Contacts and common cues for one stroke of a placed double scull. */
  export interface IDoubleScull {
    /** The bow and stroke stations bound to the same hull stroke. */
    stroke: IAutoMovieMotionHumanAquaticCrew.IPrepared;

    /** The catch, extraction and following catch in film seconds. */
    cues: readonly IAutoMovieScheduleCue[];
  }

  /**
   * Stage the contact timing for two rowers on one placed hull stroke.
   *
   * Use a constant-speed stroke from an oared vehicle plan. Both stations
   * retain their seat, stretcher, grip and blade identities. Cue the crew
   * from the same `catch`, `extraction` and `nextCatch` track, with the drive
   * ending at extraction and the recovery ending at the following catch.
   *
   * @param props The placed hull stroke, two stations and level waterline.
   * @returns The shared film cues and the two stations' contact frames.
   * @throws {AutoMovieMotionHumanRefusal} If the stroke cannot be bound or
   *   the crew's named sites are missing, shared or out of reach.
   * @see AutoMovieMotionHumanAquaticCrew.prepareScull
   * @see https://doi.org/10.1111/sms.12800 Cuijpers et al., catch and finish landmarks.
   * @mechanics delegated
   */
  export function doubleScull<Link extends string>(
    props: IAutoMovieMotionHumanAquaticCrew.IProps<Link>,
  ): IDoubleScull {
    const stroke: IAutoMovieMotionHumanAquaticCrew.IPrepared =
      AutoMovieMotionHumanAquaticCrew.prepareScull(props);
    return {
      stroke,
      cues: AutoMovieMotionHumanCue.instants({
        instants: [
          { label: "catch", time: stroke.catch },
          { label: "extraction", time: stroke.extraction },
          { label: "nextCatch", time: stroke.nextCatch },
        ],
      }),
    };
  }

  /** Surface techniques available for an in-place bout. */
  export type SurfaceKind =
    | "frontCrawl"
    | "breaststroke"
    | "backstroke"
    | "dogPaddle"
    | "treadWater"
    | "float"
    | "falter";

  /** A bout on a horizontal water plane. */
  export interface ISurfaceInPlace {
    /** The stroke, float, or loss of swimming rhythm. */
    kind: SurfaceKind;

    /** The water plane's world height in metres. */
    water: number;

    /** Whole cycles. Defaults to three, or one for `falter`, which allows one. */
    cycles?: number;
  }

  /**
   * Perform a surface stroke, float or falter at the swimmer's entry location.
   *
   * Enter immersed with both hands free. The base sets trim at the water plane
   * and supplies the stroke's cues on the action clock. The crawl varies its
   * left-arm entry with sequencing skill. Cadences are provisional staging
   * values, scaled once by the occurrence's tempo.
   *
   * `falter` dips and reaches a breath within one cycle. A `swim` action can
   * cut in at `relax` for recovery or a change of stroke. The finish remains
   * immersed, with no rigid support contacts.
   *
   * @param context The swimmer and the selected technique, water and cycles.
   * @returns The prepared bout on the `swim` family clock.
   * @throws {AutoMovieMotionHumanRefusal} For a nonimmersed entry, a busy hand,
   *   an undeclared water surface or an inadmissible cycle count.
   * @see https://doi.org/10.1055/s-2000-8855 Chollet, Chalies and Chatard (2000), front-crawl arm coordination.
   * @mechanics delegated
   */
  export function surfaceInPlace(
    context: IAutoMovieMotionHumanActionContext<ISurfaceInPlace>,
  ): IAutoMovieMotionHumanPrepared {
    AutoMovieMotionHumanEntry.base(context, ["immersed"]);
    AutoMovieMotionHumanEntry.free(context, { side: "left", axis: "leftHand" });
    AutoMovieMotionHumanEntry.free(context, {
      side: "right",
      axis: "rightHand",
    });
    const { kind, water, cycles }: ISurfaceInPlace = context.params;
    const request: IAutoMovieMotionHumanBase.IMeasureSwim = {
      stroke: kind,
      water,
      ...(cycles === undefined ? {} : { cycles }),
    };
    const measured: IAutoMovieMotionHumanBaseSwum =
      AutoMovieMotionHumanRefusal.unwrap(
        AutoMovieMotionHumanBase.measureSwim(context, request),
      );
    const phases: IAutoMovieMotionHumanPhases<"start" | "surface" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          {
            name: "surface",
            length: measured.duration,
            fixed: true,
            event: false,
          },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.swim(context, {
        ...request,
        cycles: measured.cycles,
        phases,
        start: "start",
        end: "end",
      }),
      parts: [],
      family: "swim",
      interrupts: SURFACE_CUTS,
    });
  }

  /**
   * Tread water upright at the entry location.
   *
   * @param context The immersed swimmer, water plane and optional cycle count.
   * @returns The treading row of {@link surfaceInPlace}, with `cycleN` cues.
   * @throws {AutoMovieMotionHumanRefusal} As {@link surfaceInPlace}.
   * @mechanics delegated
   */
  export function treadWater(
    context: IAutoMovieMotionHumanActionContext<Omit<ISurfaceInPlace, "kind">>,
  ): IAutoMovieMotionHumanPrepared {
    return surfaceInPlace({
      ...context,
      params: { ...context.params, kind: "treadWater" },
    });
  }

  /**
   * Float on the back at the entry location.
   *
   * @param context The immersed swimmer, water plane and optional cycle count.
   * @returns The back-float row of {@link surfaceInPlace}.
   * @throws {AutoMovieMotionHumanRefusal} As {@link surfaceInPlace}.
   * @mechanics delegated
   */
  export function floating(
    context: IAutoMovieMotionHumanActionContext<Omit<ISurfaceInPlace, "kind">>,
  ): IAutoMovieMotionHumanPrepared {
    return surfaceInPlace({
      ...context,
      params: { ...context.params, kind: "float" },
    });
  }
}

/** A new surface bout can enter when the preceding bout reaches `relax`. */
const SURFACE_CUTS: IAutoMovieMotionHumanPrepared["interrupts"] =
  AutoMovieMotionHumanCut.table({
    rows: [{ target: "swim", window: "fromRelax", blend: "smooth" }],
  });
