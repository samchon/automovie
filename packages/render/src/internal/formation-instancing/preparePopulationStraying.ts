import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
  type AutoMovieGeometryPopulationFormation,
} from "@automovie/geometry";
import type {
  IAutoMovieCompiledPopulation,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderPopulationObject } from "../../scene/formation/IAutoMovieRenderPopulationObject";
import { INSTANCE_PRECISION } from "./INSTANCE_PRECISION";
import type { IPopulationBatch } from "./IPopulationBatch";
import type { IPopulationChunk } from "./IPopulationChunk";
import type { IPopulationMember } from "./IPopulationMember";
import type { ISlotException } from "./ISlotException";

/**
 * Tell how far a drawn member strays from the even straight way between its places at
 * two seconds of `update`.
 *
 * The cues bound the distance `d` between any two places of a point of it: what the
 * unit travels, what it turns times the reach from its pivot, and what spacing and cues
 * of its own move the member in the unit. No point leaves the straight way by more than
 * `d`. A carrier turns and moves that whole motion as one rigid piece, so a carried
 * point leaves it by at most `2 d` more than a point fixed to the carrier does.
 *
 * The answer is `Infinity` where a layout cue acts, the member switches, its carrier is
 * unknown, or its batch has another level of detail that the camera could show inside the
 * span. A chunk that leaves the picture and returns keeps its place and its shape, so it
 * is bounded alike.
 *
 * @returns Metres, exactly 0 for a member that stands still.
 */
export function preparePopulationStraying(props: {
  readonly anchor: IAutoMovieCompiledPopulation["anchor"];
  readonly chunks: readonly IPopulationChunk[];
  readonly exceptions: readonly ISlotException[];
  readonly riders: readonly number[];
  readonly motion: Pick<
    AutoMovieGeometryPopulationFormation.IFormationMotionReader,
    "sample" | "variation"
  >;
}): (way: IAutoMovieRenderPopulationObject.IWay) => number {
  const { anchor, chunks, exceptions, motion } = props;
  const riders: ReadonlySet<number> = new Set(props.riders);
  const corner: THREE.Vector3 = new THREE.Vector3();
  const root: THREE.Vector3 = new THREE.Vector3();
  let index: IIndex | undefined;
  let span: ISpan | undefined;

  // Nothing is indexed for a crowd that no check asks about.
  function indexed(): IIndex {
    if (index !== undefined) return index;
    const batches: Map<THREE.Object3D, IPopulationBatch> = new Map();
    const members: Map<number, IPopulationMember> = new Map();
    for (const { batches: rows } of chunks)
      for (const batch of rows) {
        for (const mesh of batch.tiers.values()) batches.set(mesh, batch);
        for (const member of batch.members) members.set(member.slot.slot, member);
      }
    return (index = {
      batches,
      members,
      exceptions: new Map(
        exceptions.map((exception) => [exception.member.slot.slot, exception]),
      ),
    });
  }
  function spanOf(start: number, end: number): ISpan {
    if (span?.start !== start || span.end !== end)
      span = {
        start,
        end,
        ...motion.sample(start),
        unit: motion.variation(start, end),
      };
    return span;
  }

  return ({ object, slot, bounds, world, start, end, carrier }): number => {
    const { batches, members, exceptions: named } = indexed();
    if (batches.get(object)?.tiers.size !== 1 || !(start < end) || bounds.isEmpty())
      return Infinity;
    const held: typeof carrier = riders.has(slot) ? carrier : undefined;
    if (riders.has(slot) && (held === undefined || held.straying === Infinity))
      return Infinity;
    const { unit, motion: state, arrangement }: ISpan = spanOf(start, end);
    const exception: ISlotException | undefined = named.get(slot);
    const own = exception?.variation(start, end) ?? null;
    if (unit?.rearranges === true || own?.switches === true) return Infinity;
    if (unit === null && own === null && (held === undefined || held.straying === 0))
      return 0;
    const member: IPopulationMember | undefined = members.get(slot);
    if (member === undefined) return Infinity;

    root.setFromMatrixPosition(world);
    let size: number = 0;
    for (let i: number = 0; i < 8; ++i)
      size = Math.max(
        size,
        corner.set(
          i & 1 ? bounds.max.x : bounds.min.x,
          i & 2 ? bounds.max.y : bounds.min.y,
          i & 4 ? bounds.max.z : bounds.min.z,
        ).applyMatrix4(world).distanceTo(root),
      );
    const { position } = member.place.stand(arrangement);
    const place: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(position, anchor);
    const { lateral, depth } = state.spacingScale;
    // What moves the member in the group, whose origin is the pivot of the unit.
    const inner: number =
      (unit === null
        ? 0
        : (unit.lateral + unit.depth) * AutoMovieGeometryMath.hypot(place.x, place.z)) +
      (own === null ? 0 : own.offset + Math.min(own.turn, FARTHEST_TURN) * size);
    const reach: number =
      Math.max(1, Math.abs(lateral), Math.abs(depth)) * AutoMovieGeometryVector3.length(place) +
      (exception === undefined
        ? 0
        : AutoMovieGeometryVector3.length(exception.sample(start).offset)) +
      size +
      inner;
    const moved: number = inner +
      (unit === null
        ? 0
        : unit.translation + Math.min(unit.turn, FARTHEST_TURN) * reach);

    const straying: number = held === undefined ? moved : held.straying + 2 * moved;
    // The greatest coordinates that the matrices of the group and its carrier hold.
    const pivot: number =
      AutoMovieGeometryVector3.length(anchor) +
      AutoMovieGeometryVector3.length(state.translation);
    const far: number = held === undefined ? 0 : held.extent + straying + pivot;
    return straying +
      ROUNDING * (straying + reach + pivot + far) +
      4 * INSTANCE_PRECISION.relative * (reach + far);
  };
}

/** A turn of any angle moves a point by at most twice its distance from the pivot. */
const FARTHEST_TURN: number = 2;

/** Covers the binary64 rounding of the frames, the matrices and this sum, as a share of their sizes. */
const ROUNDING: number = 4096 * Number.EPSILON;

interface IIndex {
  /** The batch that each mesh draws. */
  readonly batches: ReadonlyMap<THREE.Object3D, IPopulationBatch>;

  /** The members by slot, empty where no cue can move one. */
  readonly members: ReadonlyMap<number, IPopulationMember>;

  /** The members that a cue names, a hero replaces or something carries, by slot. */
  readonly exceptions: ReadonlyMap<number, ISlotException>;
}

/** What the unit does in the latest span, since all of its members are asked for the same one. */
interface ISpan extends AutoMovieGeometryPopulationFormation.IFormationMotionSample {
  readonly start: number;
  readonly end: number;
  readonly unit: ReturnType<
    AutoMovieGeometryPopulationFormation.IFormationMotionReader["variation"]
  >;
}
