import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditTangleModel } from "../../audit/internal/AutoMovieMotionHumanAuditTangleModel";
import { HumanArmGeometry as G } from "./HumanArmGeometry";
import { HumanArmShapes as S } from "./HumanArmShapes";
import type { HumanArmTrajectoryContext } from "./HumanArmTrajectoryContext";
import type { HumanArmTrajectoryModel as M } from "./HumanArmTrajectoryModel";
import { HumanArmTrajectoryTerms as T } from "./HumanArmTrajectoryTerms";
import type { HumanArmTrajectoryWaypoint as W } from "./HumanArmTrajectoryWaypoint";

/*
 * The pair readers of an arms' trajectory context
 * (`HumanArmTrajectoryModel.IContext`): each probe's and corner's allowance
 * against each shape, the declared rests and the grasp both hands share, read
 * from the context's problem, setups, audit model, waypoints, frames and
 * sites.
 *
 * Every allowance is computed here, once, for every pair the readers can be
 * asked at each waypoint (each probe of the arm against each shape of its frame
 * and each collider of the other arm, each body corner of the frame against
 * each of the arm's own colliders, and each grasping segment's depth where a
 * shared grasp closes or parts), and held in flat arrays indexed by the pair; a
 * reader only indexes them.
 * Parameter scope: What the context built the readers from.
 * Returns: The readers.
 */
export function HumanArmTrajectoryAllowances(
  scope: HumanArmTrajectoryAllowances.IScope,
): HumanArmTrajectoryAllowances.IReaders {
  const {
    problem,
    setups,
    model,
    points,
    frames,
    sites,
  }: HumanArmTrajectoryAllowances.IScope = scope;
  const restLists: readonly (readonly M.IRest[])[] = problem.arms.map(
    (arm: Arm): readonly M.IRest[] => arm.rests ?? [],
  );
  const anyRests: boolean = restLists.some(
    (rests): boolean => rests.length !== 0,
  );
  const skin: number = T.DEPTH;
  const allSkin: readonly number[] = [skin, skin, skin];
  const forearmRests: readonly number[] = [skin, 0, skin];

  // An arm's own declared rest of a segment on a bone (`IRest`).
  function rests(a: number, own: M.Segment, bone: string): boolean {
    return restLists[a]!.some(
      (r: M.IRest): boolean => r.part === own && r.on === bone,
    );
  }

  // A declared rest, on the hold: a segment of one arm lying on a bone. A
  // contact is one pair whichever way it is read, so a rest an arm
  // declares on the other arm's segment admits that segment's probes in
  // the first arm too, as the audit reads the deeper of the two.
  function declared(
    a: number,
    k: number,
    own: M.Segment,
    bone: string,
  ): boolean {
    if (!anyRests || sites[a]![k] === undefined) return false;
    if (rests(a, own, bone)) return true;
    const b: number = problem.arms.findIndex(
      (arm: Arm): boolean =>
        bone.startsWith(arm.side) && arm !== problem.arms[a],
    );
    if (b < 0) return false;
    const theirs: M.Segment = bone.endsWith("UpperArm")
      ? "upperArm"
      : bone.endsWith("LowerArm")
        ? "lowerArm"
        : "hand";
    const mine: string = `${problem.arms[a]!.side}${own === "upperArm" ? "UpperArm" : own === "lowerArm" ? "LowerArm" : "Hand"}`;
    return rests(b, theirs, mine);
  }
  const rested: M.IContext["rested"] = (
    a: number,
    k: number,
    probe: number,
    bone: string,
  ): boolean => declared(a, k, S.segment(frames[a]![k]!, probe), bone);

  // A body corner inside one of the arm's own colliders: the audit reads
  // every pair both ways, so own-body corners keep their reference depth
  // in the arm's segments as the arm's keep theirs in the body. External
  // frame parts lie beyond the body's model and keep no reference depth.
  const lying: M.IContext["lying"] = (
    a: number,
    k: number,
    own: M.Segment,
    bone: string,
  ): boolean => sites[a]![k] !== undefined && rests(a, own, bone);

  // A declared rest is a resting contact: no deeper than where the
  // segments meet (the audit's reference depth of the pair), and drawn to
  // it by the objective; any other pair may lie `DEPTH` deeper, the skin
  // the audit allows. The segments the goal lays the hand on (the frame's
  // resting parts) are read by the hand as any other pair, since the
  // audit reads them so, and by its forearm at contact depth, read both
  // ways: a hand closed on a partner's wrist or on a weapon the partner
  // holds lays its forearm over the gripped hand, as a two-handed pistol
  // grab's redirecting forearm lies over the gun hand. An own collider's
  // corner keeps the tangle audit's reference depth in that segment; an
  // external collider has no own-body reference. An axis sphere keeps the
  // depth the arm resting at the waypoint has
  // (`HumanArmTrajectoryWaypoint.IWaypoint.placed`).
  function give(still: boolean): number {
    return still ? 0 : T.DEPTH;
  }
  function corner(
    frame: IAutoMovieMotionHumanArmGeometry.IFrame,
    probe: number,
    part: number,
  ): number {
    return AutoMovieMotionHumanAuditTangleModel.reference(
      model,
      frame.segments[probe - G.SURFACE]!,
      part,
    )[frame.corners[probe - G.SURFACE]!]!;
  }

  // A probe belongs to the same arm segment against every collider at this
  // waypoint. Resolve its segment once for both pair tables.
  const probeSegments: Uint8Array[][] = points.map(
    (point: W.IWaypoint): Uint8Array[] =>
      point.frames.map(
        (frame: IAutoMovieMotionHumanArmGeometry.IFrame): Uint8Array => {
          const segments: Uint8Array = new Uint8Array(
            G.SURFACE + frame.segments.length,
          );
          for (let probe: number = 0; probe < segments.length; ++probe)
            segments[probe] = SEGMENT[S.segment(frame, probe)];
          return segments;
        },
      ),
  );

  // Each probe against each shape of its frame, by `probe * shapes +
  // shape`. An axis sphere's depth is read from the arm resting there; a
  // shape outside the arm's reachable set (`HumanArmShapes.reachable`, taken
  // from that same resting arm) stands at least the pairs' reach beyond
  // every probe's sphere, so its exact distance exceeds the probe's radius
  // and its depth is zero without a distance query.
  const allowedTable: Float64Array[][] = points.map(
    (point: W.IWaypoint, k: number): Float64Array[] =>
      point.frames.map(
        (
          frame: IAutoMovieMotionHumanArmGeometry.IFrame,
          a: number,
        ): Float64Array => {
          const shapes: number = frame.shapes.length;
          const segments: Uint8Array = probeSegments[k]![a]!;
          const out: Float64Array = new Float64Array(
            segments.length * shapes,
          ).fill(-skin);
          const reachable: Uint8Array = new Uint8Array(shapes);
          for (const i of point.reachable[a]!) reachable[i] = 1;
          const readDeclared: boolean = anyRests && sites[a]![k] !== undefined;
          frame.shapes.forEach(
            (
              s: IAutoMovieMotionHumanArmGeometry.IShape,
              shape: number,
            ): void => {
              const lower: boolean = frame.resting.has(s.part);
              const kept: readonly number[] = readDeclared
                ? SEGMENTS.map((own: M.Segment): number =>
                    give(
                      declared(a, k, own, s.bone) ||
                        (own === "lowerArm" && lower),
                    ),
                  )
                : lower
                  ? forearmRests
                  : allSkin;
              const body: boolean = s.part >= 0 && s.part < model.parts.length;
              // External corners have no reference depth. Without a rest,
              // only reachable spheres can differ from their initial skin.
              const limit: number =
                body || kept !== allSkin
                  ? segments.length
                  : reachable[shape]
                    ? G.SURFACE
                    : 0;
              for (let probe: number = 0; probe < limit; ++probe) {
                const slack: number = kept[segments[probe]!]!;
                let v: number;
                if (probe >= G.SURFACE)
                  v = (body ? -corner(frame, probe, s.part) : 0) - slack;
                else if (reachable[shape]!) {
                  const [p, r]: readonly [IAutoMovieVector3, number] =
                    point.placed[a]!.probes[probe]!;
                  v = Math.min(0, S.gap(frame, shape, p, p) - r) - slack;
                } else v = -slack;
                out[probe * shapes + shape] = v;
              }
            },
          );
          return out;
        },
      ),
  );
  const allowed: M.IContext["allowed"] = (
    a: number,
    k: number,
    probe: number,
    shape: number,
  ): number =>
    allowedTable[k]![a]![probe * frames[a]![k]!.shapes.length + shape]!;

  // Each probe of one arm against each collider of the other, both at
  // rest, by `probe * colliders + collider`.
  const betweenTable: Float64Array[][] = points.map(
    (point: W.IWaypoint, k: number): Float64Array[] =>
      point.frames.map(
        (
          frame: IAutoMovieMotionHumanArmGeometry.IFrame,
          a: number,
        ): Float64Array => {
          const theirs: IAutoMovieMotionHumanArmGeometry.IShape[] =
            point.colliders[1 - a] ?? [];
          const segments: Uint8Array = probeSegments[k]![a]!;
          const out: Float64Array = new Float64Array(
            segments.length * theirs.length,
          );
          theirs.forEach(
            (
              s: IAutoMovieMotionHumanArmGeometry.IShape,
              shape: number,
            ): void => {
              const kept: readonly number[] =
                anyRests && sites[a]![k] !== undefined
                  ? SEGMENTS.map((own: M.Segment): number =>
                      give(declared(a, k, own, s.bone)),
                    )
                  : allSkin;
              for (let probe: number = 0; probe < segments.length; ++probe) {
                const slack: number = kept[segments[probe]!]!;
                let v: number;
                if (probe >= G.SURFACE)
                  v = -corner(frame, probe, s.part) - slack;
                else {
                  const [p, r]: readonly [IAutoMovieVector3, number] =
                    point.placed[a]!.probes[probe]!;
                  v =
                    Math.min(
                      0,
                      AutoMovieEnginePhysics.physicalShapeSegmentDistance(
                        s.pose,
                        s.shape,
                        p,
                        p,
                      ) - r,
                    ) - slack;
                }
                out[probe * theirs.length + shape] = v;
              }
            },
          );
          return out;
        },
      ),
  );
  const between: M.IContext["between"] = (
    a: number,
    k: number,
    probe: number,
    shape: number,
  ): number =>
    betweenTable[k]![a]![probe * points[k]!.colliders[1 - a]!.length + shape]!;

  // Each body corner of the frame inside each of the arm's own collider
  // shapes, one entry per shape of each collider, by `shape * corners +
  // corner`.
  const insideRows: {
    frame: IAutoMovieMotionHumanArmGeometry.IFrame;
    table: Float64Array;
  }[] = [];
  const insideTable: Float64Array[][] = points.map(
    (point: W.IWaypoint, k: number): Float64Array[] =>
      point.frames.map(
        (
          frame: IAutoMovieMotionHumanArmGeometry.IFrame,
          a: number,
        ): Float64Array => {
          // Without authored rests, these depths use the neutral model and
          // the ordered corner/collider owners. The posed points may move.
          const prior = insideRows[a];
          if (
            !anyRests &&
            prior !== undefined &&
            sameInsideLayout(prior.frame, frame)
          )
            return prior.table;
          const corners: number = frame.body.length;
          const shapes: number = frame.colliders.reduce(
            (count: number, col: Collider): number => count + col.shapes.length,
            0,
          );
          const out: Float64Array = new Float64Array(shapes * corners);
          let offset: number = 0;
          const skinByOwner: (readonly number[] | undefined)[] = [];
          function skins(own: M.Segment): readonly number[] {
            return (skinByOwner[SEGMENT[own]] ??= frame.body.map(
              (body): number =>
                give(
                  lying(a, k, own, body.bone) ||
                    (own === "lowerArm" && frame.resting.has(body.part)),
                ),
            ));
          }
          for (const col of frame.colliders) {
            if (col.shapes.length === 0) continue;
            const own: M.Segment =
              col.owner === "upper"
                ? "upperArm"
                : col.owner === "lower"
                  ? "lowerArm"
                  : "hand";
            const slack: readonly number[] | undefined =
              anyRests || (own === "lowerArm" && frame.resting.size !== 0)
                ? skins(own)
                : undefined;
            frame.body.forEach(
              (
                body: IAutoMovieMotionHumanArmGeometry.IFrame["body"][number],
                i: number,
              ): void => {
                out[offset + i] =
                  (body.part < model.parts.length
                    ? -AutoMovieMotionHumanAuditTangleModel.reference(
                        model,
                        body.part,
                        col.part,
                      )[body.corner]!
                    : 0) - (slack?.[i] ?? skin);
              },
            );
            // The baseline and resting allowance belong to the collider's
            // segment. Its shapes all read the same row.
            for (let shape: number = 1; shape < col.shapes.length; ++shape)
              out.copyWithin(
                offset + shape * corners,
                offset,
                offset + corners,
              );
            offset += col.shapes.length * corners;
          }
          if (!anyRests) insideRows[a] = { frame, table: out };
          return out;
        },
      ),
  );
  const inside: M.IContext["inside"] = (
    a: number,
    k: number,
    at: number,
    shape: number,
  ): number => insideTable[k]![a]![shape * frames[a]![k]!.body.length + at]!;

  // A grasp both hands share: on the hold a pair of segments each arm
  // declares is the grasp's contact, not a collision; as the hands close
  // on the object and part from it the pair keeps its depth on the hold
  // by the share of the reach still made, down to the margin every pair
  // keeps at rest, so a parting hand leaves the other arm, never passes
  // through it. That depth is the grasping segment's deepest probe in the
  // other arm's shape with both arms at the goal's own solution (`guess`),
  // read at the waypoint's own base as the rest reference is; the solved
  // hold lies near, not on, the guess. It is read only at the waypoints a
  // grasp closes or parts at, for each segment an arm grasps with. A rest
  // one arm declares on a segment of the other (crossed arms' forearm over
  // the other forearm) is the same pair contact, kept by the share as the
  // arms close into it and part from it; on the hold it rests no deeper
  // than where the segments meet at the goal's own solution (the share's
  // whole depth, `IRest`), where a shared grasp's segments close on the
  // object between them unbounded.
  const grasping: boolean =
    problem.arms.length === 2 &&
    problem.arms.every((arm: Arm): boolean => (arm.grasp ?? []).length !== 0);
  // Whether arm `a`'s segment `own` rests on the other arm's `other`, as
  // either arm declares it.
  function crossed(a: number, own: M.Segment, other: M.Segment): boolean {
    if (problem.arms.length !== 2) return false;
    const mine: Arm = problem.arms[a]!;
    const theirs: Arm = problem.arms[1 - a]!;
    return (
      (mine.rests ?? []).some(
        (r: M.IRest): boolean =>
          r.part === own && r.on === boneOf(theirs.side, other),
      ) ||
      (theirs.rests ?? []).some(
        (r: M.IRest): boolean =>
          r.part === other && r.on === boneOf(mine.side, own),
      )
    );
  }
  const crossing: boolean =
    problem.arms.length === 2 &&
    problem.arms.some((_: Arm, a: number): boolean =>
      SEGMENTS.some((own: M.Segment): boolean =>
        SEGMENTS.some((other: M.Segment): boolean => crossed(a, own, other)),
      ),
    );
  const joining: boolean = grasping || crossing;
  // Whether arm `a`'s segment `own` meets the other arm by a shared grasp or
  // a declared cross-arm rest.
  function meeting(a: number, own: M.Segment): boolean {
    return (
      (grasping && (problem.arms[a]!.grasp ?? []).includes(own)) ||
      SEGMENTS.some((other: M.Segment): boolean => crossed(a, own, other))
    );
  }
  const holding: readonly boolean[] = problem.times.map(
    (_: number, k: number): boolean =>
      problem.arms.every((arm: Arm): boolean => arm.sites[k] !== undefined),
  );
  const shares: readonly number[] = problem.times.map(
    (seconds: number, k: number): number =>
      joining && !holding[k]!
        ? Math.min(1, Math.max(0, problem.share?.(seconds) ?? 0))
        : 0,
  );
  const guessed: number[][] | undefined =
    joining &&
    problem.arms.every((arm: Arm): boolean => arm.guess !== undefined)
      ? problem.arms.map((arm: Arm, a: number): number[] =>
          G.encode(setups[a]!, arm.guess!),
        )
      : undefined;
  const depths: (Float64Array | undefined)[][][] = problem.times.map(
    (_: number, k: number): (Float64Array | undefined)[][] => {
      if (
        guessed === undefined ||
        (shares[k]! <= 0 && !(crossing && holding[k]!))
      )
        return [];
      const held: IAutoMovieMotionHumanArmGeometry.IPlaced[] = setups.map(
        (
          setup: IAutoMovieMotionHumanArmGeometry.ISetup,
          b: number,
        ): IAutoMovieMotionHumanArmGeometry.IPlaced =>
          G.placed(setup, frames[b]![k]!, guessed[b]!),
      );
      return held.map(
        (
          ownArm: IAutoMovieMotionHumanArmGeometry.IPlaced,
          a: number,
        ): (Float64Array | undefined)[] => {
          const theirs: IAutoMovieMotionHumanArmGeometry.IShape[] = S.colliders(
            frames[1 - a]![k]!,
            held[1 - a]!,
          );
          return SEGMENTS.map((own: M.Segment): Float64Array | undefined =>
            meeting(a, own)
              ? Float64Array.from(
                  theirs,
                  (s: IAutoMovieMotionHumanArmGeometry.IShape): number => {
                    let deepest: number = 0;
                    ownArm.probes.forEach(
                      (
                        [p, r]: readonly [IAutoMovieVector3, number],
                        probe: number,
                      ): void => {
                        if (
                          probe >= G.SURFACE &&
                          S.segment(frames[a]![k]!, probe) === own
                        )
                          deepest = Math.max(
                            deepest,
                            r -
                              AutoMovieEnginePhysics.physicalShapeSegmentDistance(
                                s.pose,
                                s.shape,
                                p,
                                p,
                              ),
                          );
                      },
                    );
                    return deepest;
                  },
                )
              : undefined,
          );
        },
      );
    },
  );
  const grasped: M.IContext["grasped"] = (
    a: number,
    k: number,
    own: M.Segment,
    other: M.Segment,
    shape: number,
  ): number | undefined => {
    const shared: boolean =
      grasping &&
      problem.arms[a]!.grasp!.includes(own) &&
      problem.arms[1 - a]!.grasp!.includes(other);
    if (!shared && !crossed(a, own, other)) return undefined;
    const depth: Float64Array | undefined = depths[k]![a]?.[SEGMENT[own]];
    // On the hold a declared rest meets at the goal's own depth; without a
    // goal solution to read it from, it stays unbounded as a grasp's.
    if (holding[k]!)
      return shared || depth === undefined ? Infinity : depth[shape]!;
    const share: number = shares[k]!;
    if (share <= 0) return 0;
    return depth === undefined ? 0 : share * depth[shape]!;
  };

  return { rested, allowed, between, lying, inside, grasped };
}

/* The inputs to a body's corner reference depths, in table order. */
function sameInsideLayout(
  prior: IAutoMovieMotionHumanArmGeometry.IFrame,
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
): boolean {
  return (
    prior.body.length === frame.body.length &&
    prior.colliders.length === frame.colliders.length &&
    frame.body.every((body, i): boolean => {
      const previous = prior.body[i]!;
      return (
        body.part === previous.part &&
        body.corner === previous.corner &&
        frame.resting.has(body.part) === prior.resting.has(previous.part)
      );
    }) &&
    frame.colliders.every((col, i): boolean => {
      const previous = prior.colliders[i]!;
      return (
        col.part === previous.part &&
        col.owner === previous.owner &&
        col.shapes.length === previous.shapes.length
      );
    })
  );
}

/*
 * What the pair readers read and what they are.
 */
export namespace HumanArmTrajectoryAllowances {
  /*
   * What an arms' trajectory context builds its pair readers from.
   */
  export interface IScope {
    /*
     * The problem.
     */
    problem: HumanArmTrajectoryContext.IProblem;

    /*
     * Each arm's setup.
     */
    setups: IAutoMovieMotionHumanArmGeometry.ISetup[];

    /*
     * The body's tangle audit model.
     */
    model: IAutoMovieMotionHumanAuditTangleModel.IModel;

    /*
     * Each waypoint's record.
     */
    points: W.IWaypoint[];

    /*
     * Each arm's frame at each waypoint.
     */
    frames: IAutoMovieMotionHumanArmGeometry.IFrame[][];

    /*
     * Each arm's site at each waypoint.
     */
    sites: (M.ISite | undefined)[][];
  }

  /*
   * The context members the pair readers are.
   */
  export type Reader =
    | "rested"
    | "allowed"
    | "between"
    | "lying"
    | "inside"
    | "grasped";

  /*
   * The pair readers.
   */
  export type IReaders = Pick<M.IContext, Reader>;
}

/*
 * The arm's three segments, in the order the tables index them.
 */
const SEGMENTS: readonly M.Segment[] = ["upperArm", "lowerArm", "hand"];

/*
 * Each segment's index in `SEGMENTS`.
 */
const SEGMENT: Readonly<Record<M.Segment, number>> = {
  upperArm: 0,
  lowerArm: 1,
  hand: 2,
};

/*
 * An arm segment's bone on a side.
 */
function boneOf(side: string, segment: M.Segment): string {
  return `${side}${segment === "upperArm" ? "UpperArm" : segment === "lowerArm" ? "LowerArm" : "Hand"}`;
}

/*
 * One arm of the problem.
 */
type Arm = HumanArmTrajectoryContext.IProblem["arms"][number];

/*
 * One collider of an arm's frame.
 */
type Collider = IAutoMovieMotionHumanArmGeometry.IFrame["colliders"][number];
