import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditTangleModel } from "../../audit/internal/AutoMovieMotionHumanAuditTangleModel";
import { HUMAN_ARM_SURFACE_PROBE } from "./HUMAN_ARM_SURFACE_PROBE";
import { encodeHumanArm } from "./encodeHumanArm";
import { placeHumanArm } from "./placeHumanArm";
import { HumanArmShapes } from "./HumanArmShapes";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HUMAN_ARM_TRAJECTORY_DEPTH } from "./HUMAN_ARM_TRAJECTORY_DEPTH";
import type { IHumanArmTrajectoryAllowancesScope } from "./IHumanArmTrajectoryAllowancesScope";
import type { IHumanArmTrajectoryAllowancesReaders } from "./IHumanArmTrajectoryAllowancesReaders";
import type { IHumanArmTrajectoryWaypoint } from "./IHumanArmTrajectoryWaypoint";
import type { IHumanArmTrajectoryContextProblem } from "./IHumanArmTrajectoryContextProblem";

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
  scope: IHumanArmTrajectoryAllowancesScope,
): IHumanArmTrajectoryAllowancesReaders {
  const {
    problem,
    setups,
    model,
    points,
    frames,
    sites,
  }: IHumanArmTrajectoryAllowancesScope = scope;
  const anyRests: boolean = problem.arms.some(
    (arm: Arm): boolean => (arm.rests ?? []).length !== 0,
  );
  const skin: number = HUMAN_ARM_TRAJECTORY_DEPTH;
  const allSkin: readonly number[] = [skin, skin, skin];
  const forearmRests: readonly number[] = [skin, 0, skin];

  // Whether each arm declares a rest of a segment on a bone (`IRest`).
  const rests: readonly ReturnType<typeof prepareRests>[] = problem.arms.map(
    (arm: Arm): ReturnType<typeof prepareRests> =>
      prepareRests(arm.rests ?? []),
  );

  // A declared rest, on the hold: a segment of one arm lying on a bone. A
  // contact is one pair whichever way it is read, so a rest an arm
  // declares on the other arm's segment admits that segment's probes in
  // the first arm too, as the audit reads the deeper of the two.
  function declares(a: number, own: number, bone: string): boolean {
    if (rests[a]!(own, bone)) return true;
    const b: number = problem.arms.findIndex(
      (arm: Arm): boolean =>
        bone.startsWith(arm.side) && arm !== problem.arms[a],
    );
    if (b < 0) return false;
    const theirs: number = bone.endsWith("UpperArm")
      ? 0
      : bone.endsWith("LowerArm")
        ? 1
        : 2;
    return rests[b]!(theirs, boneOf(problem.arms[a]!.side, SEGMENTS[own]!));
  }
  // The same for every bone of a rig, by the arm, the segment and the bone's
  // own index.
  const declaredBones: boolean[][][] = anyRests
    ? problem.arms.map((_: Arm, a: number): boolean[][] =>
        SEGMENTS.map((_own: HumanArmTrajectoryModel.Segment, own: number) => {
          const bones: boolean[] = [];
          for (const bone of Object.keys(
            AutoMovieEngineBoneIndex,
          ) as AutoMovieHumanoidBone[])
            bones[AutoMovieEngineBoneIndex[bone]] = declares(a, own, bone);
          return bones;
        }),
      )
    : [];
  function declared(a: number, k: number, own: number, bone: string): boolean {
    if (!anyRests || sites[a]![k] === undefined) return false;
    const index: number | undefined =
      AutoMovieEngineBoneIndex[bone as AutoMovieHumanoidBone];
    // A segment no human body carries has no bone of a rig.
    return index === undefined
      ? declares(a, own, bone)
      : declaredBones[a]![own]![index]!;
  }

  // A body corner inside one of the arm's own colliders: the audit reads
  // every pair both ways, so own-body corners keep their reference depth
  // in the arm's segments as the arm's keep theirs in the body. External
  // frame parts lie beyond the body's model and keep no reference depth.
  const lying: HumanArmTrajectoryModel.IContext["lying"] = (
    a: number,
    k: number,
    own: HumanArmTrajectoryModel.Segment,
    bone: string,
  ): boolean =>
    sites[a]![k] !== undefined && rests[a]!(segmentIndex(own), bone);

  // Whether the hand rests on each part of each frame, by the part.
  const restingParts: readonly (readonly (readonly boolean[])[])[] =
    points.map((point: IHumanArmTrajectoryWaypoint): boolean[][] =>
      point.frames.map(
        (frame: IAutoMovieMotionHumanArmGeometry.IFrame): boolean[] => {
          const out: boolean[] = [];
          for (const part of frame.resting) out[part] = true;
          return out;
        },
      ),
    );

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
  // external collider has no own-body reference.
  function give(still: boolean): number {
    return still ? 0 : HUMAN_ARM_TRAJECTORY_DEPTH;
  }
  function corner(
    frame: IAutoMovieMotionHumanArmGeometry.IFrame,
    probe: number,
    part: number,
  ): number {
    return AutoMovieMotionHumanAuditTangleModel.reference(
      model,
      frame.segments[probe - HUMAN_ARM_SURFACE_PROBE]!,
      part,
    )[frame.corners[probe - HUMAN_ARM_SURFACE_PROBE]!]!;
  }

  // A probe belongs to the same arm segment against every collider at this
  // waypoint. Resolve its segment once for both pair tables.
  const probeSegments: Uint8Array[][] = points.map(
    (point: IHumanArmTrajectoryWaypoint): Uint8Array[] =>
      point.frames.map(
        (frame: IAutoMovieMotionHumanArmGeometry.IFrame): Uint8Array => {
          const segments: Uint8Array = new Uint8Array(
            HUMAN_ARM_SURFACE_PROBE + frame.segments.length,
          );
          for (let probe: number = 0; probe < segments.length; ++probe)
            segments[probe] = segmentIndex(
              HumanArmShapes.segment(frame, probe),
            );
          return segments;
        },
      ),
  );
  const rested: HumanArmTrajectoryModel.IContext["rested"] = (
    a: number,
    k: number,
    probe: number,
    bone: string,
  ): boolean => declared(a, k, probeSegments[k]![a]![probe]!, bone);

  // Each probe against each shape of its frame, by `probe * shapes +
  // shape`. Only the collider probes are read against the shapes (the
  // pairs and their sweeps, `HumanArmTrajectoryPairs.deepest`,
  // `HumanArmTrajectorySweep.links`); an axis sphere's entry keeps the skin
  // and no reader asks for it.
  const allowedTable: Float64Array[][] = points.map(
    (point: IHumanArmTrajectoryWaypoint, k: number): Float64Array[] =>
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
          const readDeclared: boolean = anyRests && sites[a]![k] !== undefined;
          frame.shapes.forEach(
            (
              s: IAutoMovieMotionHumanArmGeometry.IShape,
              shape: number,
            ): void => {
              const lower: boolean = restingParts[k]![a]![s.part] === true;
              const kept: readonly number[] = readDeclared
                ? [0, 1, 2].map((own: number): number =>
                    give(declared(a, k, own, s.bone) || (own === 1 && lower)),
                  )
                : lower
                  ? forearmRests
                  : allSkin;
              const body: boolean = s.part >= 0 && s.part < model.parts.length;
              // External corners have no reference depth: without a rest,
              // their collider probes keep the initial skin.
              if (!body && kept === allSkin) return;
              for (
                let probe: number = HUMAN_ARM_SURFACE_PROBE;
                probe < segments.length;
                ++probe
              )
                out[probe * shapes + shape] =
                  (body ? -corner(frame, probe, s.part) : 0) -
                  kept[segments[probe]!]!;
            },
          );
          return out;
        },
      ),
  );
  const allowed: HumanArmTrajectoryModel.IContext["allowed"] = (
    a: number,
    k: number,
    probe: number,
    shape: number,
  ): number =>
    allowedTable[k]![a]![probe * frames[a]![k]!.shapes.length + shape]!;

  // Each probe of one arm against each collider of the other, both at
  // rest, by `probe * colliders + collider`.
  const betweenTable: Float64Array[][] = points.map(
    (point: IHumanArmTrajectoryWaypoint, k: number): Float64Array[] =>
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
                  ? [0, 1, 2].map((own: number): number =>
                      give(declared(a, k, own, s.bone)),
                    )
                  : allSkin;
              // Only the collider probes are read against the other arm
              // (`HumanArmTrajectoryOverlap.crossing`).
              for (
                let probe: number = HUMAN_ARM_SURFACE_PROBE;
                probe < segments.length;
                ++probe
              ) {
                const slack: number = kept[segments[probe]!]!;
                out[probe * theirs.length + shape] =
                  -corner(frame, probe, s.part) - slack;
              }
            },
          );
          return out;
        },
      ),
  );
  const between: HumanArmTrajectoryModel.IContext["between"] = (
    a: number,
    k: number,
    probe: number,
    shape: number,
  ): number =>
    betweenTable[k]![a]![probe * points[k]!.colliders[1 - a]!.length + shape]!;

  // Each body corner of the frame inside each of the arm's own collider
  // shapes, one entry per shape of each collider, by `shape * corners +
  // corner`, one table per arm and waypoint.
  const insideTable: Float64Array[][] = frames.map(
    (
      armFrames: readonly IAutoMovieMotionHumanArmGeometry.IFrame[],
      a: number,
    ): Float64Array[] =>
      armFrames.reduce<Float64Array[]>(
        (
          tables: Float64Array[],
          frame: IAutoMovieMotionHumanArmGeometry.IFrame,
          k: number,
        ): Float64Array[] => {
          // Without authored rests, these depths use the neutral model and
          // the ordered corner/collider owners. The posed points may move.
          if (
            !anyRests &&
            k > 0 &&
            sameInsideLayout(
              armFrames[k - 1]!,
              frame,
              restingParts[k - 1]![a]!,
              restingParts[k]![a]!,
            )
          )
            return [...tables, tables[k - 1]!];
          const corners: number = frame.body.length;
          const shapes: number = frame.colliders.reduce(
            (count: number, col: Collider): number => count + col.shapes.length,
            0,
          );
          const out: Float64Array = new Float64Array(shapes * corners);
          let offset: number = 0;
          // Each segment's skin at each corner, where it is not the same at all.
          const skins: readonly (readonly number[] | undefined)[] =
            SEGMENTS.map(
              (
                own: HumanArmTrajectoryModel.Segment,
                s: number,
              ): number[] | undefined =>
                anyRests || (s === 1 && frame.resting.length !== 0)
                  ? frame.body.map((body): number =>
                      give(
                        lying(a, k, own, body.bone) ||
                          (s === 1 &&
                            restingParts[k]![a]![body.part] === true),
                      ),
                    )
                  : undefined,
            );
          for (const col of frame.colliders) {
            if (col.shapes.length === 0) continue;
            const slack: readonly number[] | undefined =
              skins[col.owner === "upper" ? 0 : col.owner === "lower" ? 1 : 2];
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
          return [...tables, out];
        },
        [],
      ),
  );
  const inside: HumanArmTrajectoryModel.IContext["inside"] = (
    a: number,
    k: number,
    at: number,
    shape: number,
  ): number => insideTable[a]![k]![shape * frames[a]![k]!.body.length + at]!;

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
  // Whether each arm's segment grasps, by the segment.
  const grasps: readonly (readonly boolean[])[] = problem.arms.map(
    (arm: Arm): boolean[] => {
      const out: boolean[] = [false, false, false];
      for (const own of arm.grasp ?? []) out[segmentIndex(own)] = true;
      return out;
    },
  );
  // Whether arm `a`'s segment `own` rests on the other arm's `other`, as
  // either arm declares it, by `[a][own][other]`.
  const crossed: readonly (readonly (readonly boolean[])[])[] =
    problem.arms.map((mine: Arm, a: number): boolean[][] => {
      const theirs: Arm | undefined =
        problem.arms.length === 2 ? problem.arms[1 - a] : undefined;
      return SEGMENTS.map(
        (own: HumanArmTrajectoryModel.Segment, s: number): boolean[] =>
          SEGMENTS.map(
            (other: HumanArmTrajectoryModel.Segment, o: number): boolean =>
              theirs !== undefined &&
              (rests[a]!(s, boneOf(theirs.side, other)) ||
                rests[1 - a]!(o, boneOf(mine.side, own))),
          ),
      );
    });
  const crossing: boolean = crossed.some((arm): boolean =>
    arm.some((own): boolean => own.some(Boolean)),
  );
  const joining: boolean = grasping || crossing;
  // Whether each arm's segment meets the other arm by a shared grasp or a
  // declared cross-arm rest, by the segment.
  const meeting: readonly (readonly boolean[])[] = problem.arms.map(
    (_: Arm, a: number): boolean[] =>
      SEGMENTS.map(
        (_own: HumanArmTrajectoryModel.Segment, s: number): boolean =>
          (grasping && grasps[a]![s]!) || crossed[a]![s]!.some(Boolean),
      ),
  );
  const holding: readonly boolean[] = problem.times.map(
    (_: number, k: number): boolean =>
      problem.arms.every((arm: Arm): boolean => arm.sites[k] !== undefined),
  );
  const ratios: readonly number[] = problem.times.map(
    (t: number, k: number): number =>
      joining && !holding[k]!
        ? Math.min(1, Math.max(0, problem.share?.(t) ?? 0))
        : 0,
  );
  const guessed: number[][] | undefined =
    joining &&
    problem.arms.every((arm: Arm): boolean => arm.guess !== undefined)
      ? problem.arms.map((arm: Arm, a: number): number[] =>
          encodeHumanArm(setups[a]!, arm.guess!),
        )
      : undefined;
  const depths: (Float64Array | undefined)[][][] = problem.times.map(
    (_: number, k: number): (Float64Array | undefined)[][] => {
      if (
        guessed === undefined ||
        (ratios[k]! <= 0 && !(crossing && holding[k]!))
      )
        return [];
      const held: IAutoMovieMotionHumanArmGeometry.IPlaced[] = setups.map(
        (
          setup: IAutoMovieMotionHumanArmGeometry.ISetup,
          b: number,
        ): IAutoMovieMotionHumanArmGeometry.IPlaced =>
          placeHumanArm(setup, frames[b]![k]!, guessed[b]!),
      );
      return held.map(
        (
          ownArm: IAutoMovieMotionHumanArmGeometry.IPlaced,
          a: number,
        ): (Float64Array | undefined)[] => {
          const theirs: IAutoMovieMotionHumanArmGeometry.IShape[] =
            HumanArmShapes.prepareColliders(frames[1 - a]![k]!)(held[1 - a]!);
          return meeting[a]!.map((meets: boolean, own: number): Float64Array | undefined =>
            meets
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
                          probe >= HUMAN_ARM_SURFACE_PROBE &&
                          probeSegments[k]![a]![probe] === own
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
  const grasped: HumanArmTrajectoryModel.IContext["grasped"] = (
    a: number,
    k: number,
    own: HumanArmTrajectoryModel.Segment,
    other: HumanArmTrajectoryModel.Segment,
    shape: number,
  ): number | undefined => {
    const s: number = segmentIndex(own);
    const o: number = segmentIndex(other);
    const shared: boolean = grasping && grasps[a]![s]! && grasps[1 - a]![o]!;
    if (!shared && !crossed[a]![s]![o]!) return undefined;
    const depth: Float64Array | undefined = depths[k]![a]?.[s];
    // On the hold a declared rest meets at the goal's own depth; without a
    // goal solution to read it from, it stays unbounded as a grasp's.
    if (holding[k]!)
      return shared || depth === undefined ? Infinity : depth[shape]!;
    const ratio: number = ratios[k]!;
    if (ratio <= 0) return 0;
    return depth === undefined ? 0 : ratio * depth[shape]!;
  };

  return { rested, allowed, between, lying, inside, grasped };
}

/*
 * Whether an arm rests a segment on a bone, as its declared rests say.
 */
function prepareRests(
  rests: readonly HumanArmTrajectoryModel.IRest[],
): (own: number, bone: string) => boolean {
  // Each segment's rests on a rig's bones, at the bone's own index, and those
  // on a segment no human body carries.
  const bones: boolean[][] = SEGMENTS.map((): boolean[] => []);
  const outside: HumanArmTrajectoryModel.IRest[] = [];
  for (const rest of rests) {
    const index: number | undefined =
      AutoMovieEngineBoneIndex[rest.on as AutoMovieHumanoidBone];
    if (index === undefined) outside.push(rest);
    else bones[segmentIndex(rest.part)]![index] = true;
  }
  return (own: number, bone: string): boolean => {
    const index: number | undefined =
      AutoMovieEngineBoneIndex[bone as AutoMovieHumanoidBone];
    return index === undefined
      ? outside.some(
          (rest: HumanArmTrajectoryModel.IRest): boolean =>
            segmentIndex(rest.part) === own && rest.on === bone,
        )
      : bones[own]![index] === true;
  };
}

/* The inputs to a body's corner reference depths, in table order. */
function sameInsideLayout(
  prior: IAutoMovieMotionHumanArmGeometry.IFrame,
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
  restingBefore: readonly boolean[],
  resting: readonly boolean[],
): boolean {
  return (
    prior.body.length === frame.body.length &&
    prior.colliders.length === frame.colliders.length &&
    frame.body.every((body, i): boolean => {
      const previous = prior.body[i]!;
      return (
        body.part === previous.part &&
        body.corner === previous.corner &&
        (resting[body.part] === true) === (restingBefore[previous.part] === true)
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
 * The arm's three segments, in the order the tables index them.
 */
const SEGMENTS: readonly HumanArmTrajectoryModel.Segment[] = ["upperArm", "lowerArm", "hand"];

/*
 * A segment's index in `SEGMENTS`.
 */
function segmentIndex(segment: HumanArmTrajectoryModel.Segment): number {
  return segment === "upperArm" ? 0 : segment === "lowerArm" ? 1 : 2;
}

/*
 * An arm segment's bone on a side.
 */
function boneOf(side: string, segment: HumanArmTrajectoryModel.Segment): string {
  return `${side}${segment === "upperArm" ? "UpperArm" : segment === "lowerArm" ? "LowerArm" : "Hand"}`;
}

/*
 * One arm of the problem.
 */
type Arm = IHumanArmTrajectoryContextProblem["arms"][number];

/*
 * One collider of an arm's frame.
 */
type Collider = IAutoMovieMotionHumanArmGeometry.IFrame["colliders"][number];
