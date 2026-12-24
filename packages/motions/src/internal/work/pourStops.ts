import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
} from "@automovie/interface";

import type { handledBeat } from "./handledBeat";

/**
 * Bring the lip of a vessel over a mouth, tilt it there, let it run and set it upright.
 *
 * It publishes `<name>Over`, `<name>Poured` as the vessel is tilted and `<name>Righted`.
 */
export function pourStops(
  props: pourStops.IPour,
): readonly handledBeat.IStop[] {
  const { name, prop, lip, mouth, gap, tilt, way, tip, flow } = props;
  const upright: IAutoMovieMotionFrameTargetProportional = {
    type: "proportional",
    of: { type: "site", entity: prop, site: lip },
    axes: "heading",
    x: { from: mouth },
    y: { from: mouth, metres: gap },
    z: { from: mouth },
  };
  return [
    {
      name: `${name}Over`,
      seconds: way,
      move: { type: "at", site: lip, target: upright },
    },
    {
      name: `${name}Poured`,
      seconds: tip,
      hold: flow,
      move: { type: "at", site: lip, target: { ...upright, pitch: tilt } },
    },
    {
      name: `${name}Righted`,
      seconds: tip,
      move: { type: "at", site: lip, target: upright },
    },
  ];
}

/** Companion types of {@link pourStops}. */
export namespace pourStops {
  /** What is poured where. */
  export interface IPour {
    /** The stem of the published instants. */
    readonly name: string;

    readonly prop: string;

    /** The site it runs out over, +Y up as the vessel stands. */
    readonly lip: string;

    /** The middle of the opening it runs into. */
    readonly mouth: IAutoMovieMotionFrameTarget;

    /** Metres of the lip above the mouth. */
    readonly gap: number;

    /** Degrees the vessel is tilted, positive forward. */
    readonly tilt: number;

    /**
     * Seconds to the mouth.
     *
     * @exclusiveMinimum 0
     */
    readonly way: number;

    /**
     * Seconds of the tilt, and again of setting it upright.
     *
     * @exclusiveMinimum 0
     */
    readonly tip: number;

    /**
     * Seconds it stays tilted.
     *
     * @exclusiveMinimum 0
     */
    readonly flow: number;
  }
}
