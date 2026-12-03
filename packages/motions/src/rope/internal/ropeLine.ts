import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionTarget,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * A rope as a taut line: a fixed prop's `bar` affordance between its two ends
 * in world metres, its axis along the bar's `+X`. The upper end of an upright
 * line is its anchor.
 */
export namespace ropeLine {
  /*
   * A staged point of a rope, world metres.
   */
  export interface IPoint {
    name: string;
    point: IAutoMovieVector3;
  }

  /*
   * The placement reader and film start a rope line uses.
   */
  export type IRead = Pick<
    IAutoMovieMotionHumanActionContext,
    "prop" | "offset"
  >;

  /*
   * The staged action's root and fallback target reader.
   */
  export interface IAim {
    /*
     * Root of the character on the climb's entering frame.
     */
    entry: IAimEntry;

    /*
     * Resolve any unstaged target on its film clock.
     */
    prepareAim: IAutoMovieMotionHumanActionContext["prepareAim"];
  }

  /*
   * A rope line in world metres.
   */
  export interface ILine {
    /*
     * The line's lower end, or its `-X` end when level, world metres.
     */
    low: IAutoMovieVector3;

    /*
     * The line's upper end, the anchor, or its `+X` end when level, world
     * metres.
     */
    high: IAutoMovieVector3;

    /*
     * Unit direction from low to high.
     */
    axis: IAutoMovieVector3;

    /*
     * Length, metres.
     */
    length: number;

    /*
     * The floor the rope's prop stands on, its origin's height, world metres.
     */
    floor: number;
  }

  /*
   * Read a rope line.
   * Parameter context: The action's context.
   * Parameter subject: The rope prop.
   * Parameter id: Its bar affordance.
   * Returns: The line.
   * If the prop moves or has no bar of that id with a
   * length.
   */
  export function read(
    context: IRead,
    subject: string,
    id: string,
    mode?: "fixedRigid",
  ): ILine {
    const reader: IAutoMovieMotionHumanPropReader = context.prop(subject);
    const bar: IAutoMovieAffordance | undefined = reader.prop.affordances?.find(
      (item: IAutoMovieAffordance): boolean =>
        item.id === id && item.kind === "bar",
    );
    if (
      reader.prop.motion !== undefined ||
      bar?.length === undefined ||
      bar.length <= 0
    )
      throw refusal("line", id, `${subject} has no fixed rope line ${id}`);
    if (
      mode === "fixedRigid" &&
      (reader.prop.fixed !== true ||
        reader.prop.soft !== undefined ||
        (reader.prop.tethers?.length ?? 0) !== 0 ||
        bar.frame.scale.x !== 1)
    )
      throw refusal("line", id, "the crawl needs a fixed rigid rope of unit length scale");
    const world: IAutoMovieRigidTransform = reader.frame(context.offset);
    const center: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      world.position,
      AutoMovieEngineQuaternion.rotateVector(
        world.rotation,
        bar.frame.translation,
      ),
    );
    let axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.multiply(world.rotation, bar.frame.rotation),
      { x: 1, y: 0, z: 0 },
    );
    if (axis.y < -1e-6) axis = AutoMovieEngineVector3.scale(axis, -1);
    return {
      low: AutoMovieEngineVector3.add(
        center,
        AutoMovieEngineVector3.scale(axis, -bar.length / 2),
      ),
      high: AutoMovieEngineVector3.add(
        center,
        AutoMovieEngineVector3.scale(axis, bar.length / 2),
      ),
      axis,
      length: bar.length,
      floor: world.position.y,
    };
  }

  /*
   * The point of a line at a height, clamped to its ends.
   * Parameter line: The line.
   * Parameter height: The height, world metres.
   * Returns: The point on the line at that height, or the nearer end.
   */
  export function prepareAtHeight(
    line: ILine,
  ): (height: number) => IAutoMovieVector3 {
    // A level line has one place at every height: its middle.
    if (Math.abs(line.axis.y) < 1e-6) {
      const middle: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
        line.low,
        line.high,
      )(0.5);
      return (): IAutoMovieVector3 => middle;
    }
    return (height: number): IAutoMovieVector3 => {
      const along: number = (height - line.low.y) / line.axis.y;
      return AutoMovieEngineVector3.add(
        line.low,
        AutoMovieEngineVector3.scale(
          line.axis,
          Math.max(0, Math.min(line.length, along)),
        ),
      );
    };
  }

  /*
   * The rope crossings' refusal.
   * Parameter axis: The refused parameter's path.
   * Parameter value: The refused value.
   * Parameter reason: Why it is refused.
   * Returns: The refusal to throw.
   */
  export function refusal(
    axis: string,
    value: unknown,
    reason: string,
  ): AutoMovieMotionHumanRefusal {
    return new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis,
      value,
      reason,
      fix: "stage a longer rope or a nearer landing",
    });
  }

  /*
   * Aim a staged point of the named rope, else the action's own target.
   * Parameter context: The action's context.
   * Parameter rope: The rope prop.
   * Parameter staged: The rope's staged points by name, world metres.
   * Parameter line: The rope's line, which a hand's grip faces square across toward
   * the climber.
   * Returns: The aim the support law reads.
   */
  export function prepareAim(
    context: IAim,
    rope: string,
    staged: readonly IPoint[],
    line: ILine,
  ): IAutoMovieMotionHumanActionContext["prepareAim"] {
    // A hand closes round the rope from the climber's side of it: its grip
    // faces from the rope toward the body, square to the rope's axis, so it
    // keeps one attitude wherever along the rope the hand is, never one the
    // wrist must turn through as the hands pass above and below the
    // shoulders. A foot stands on a hold that faces up.
    const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      context.entry.posture.root,
      line.low,
    );
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      d,
      AutoMovieEngineVector3.scale(
        line.axis,
        AutoMovieEngineVector3.dot(d, line.axis),
      ),
    );
    const out: IAutoMovieVector3 =
      AutoMovieEngineVector3.length(across) > 1e-6
        ? AutoMovieEngineVector3.normalize(across)
        : { x: 0, y: 1, z: 0 };
    // Each staged point with the normal its name gives it: a hand's grip faces
    // along `out`, anything else faces up.
    const aimed: { name: string; point: IAutoMovieVector3; normal: IAutoMovieVector3 }[] =
      staged.map(
        ({
          name,
          point,
        }: IPoint): {
          name: string;
          point: IAutoMovieVector3;
          normal: IAutoMovieVector3;
        } => ({
          name,
          point,
          normal: name.includes("Hand") ? out : { x: 0, y: 1, z: 0 },
        }),
      );
    return (reference: IAutoMovieMotionTarget) => {
      const found =
        reference.kind === "prop" && reference.subject === rope
          ? aimed.find(
              ({ name }: { name: string }): boolean => name === reference.point,
            )
          : undefined;
      if (found === undefined) return context.prepareAim(reference);
      return () => ({ point: found.point, normal: found.normal });
    };
  }

  /** The `entry` of `IAim`. */
  export interface IAimEntry {
    posture: Pick<IAutoMovieMotionHumanPosture, "root">;
  }
}
