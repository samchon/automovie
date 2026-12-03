import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import { AutoMovieMotionProp } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { qclose } from "../../internal/qclose";
import { vclose } from "../../internal/vclose";
import { PropFractureFixture } from "./internal/PropFractureFixture";

type IBounds = PropFractureFixture.IBounds;
type IStageBlock = PropFractureFixture.IStageBlock;
type Link = PropFractureFixture.Link;
const { bounds, stageBlock }: typeof PropFractureFixture = PropFractureFixture;

/**
 * Stop each staged piece at its first level-floor contact.
 *
 * Scenarios:
 * 1. Two fixed-attitude pieces start from rest at the same fracture cue.
 *    The piece with the lower rotated vertex contacts and stops first.
 * 2. Both pieces clear the floor through shuffled flight samples and hold
 *    their floor poses from their published cues onward.
 * 3. Contact at release and at the closing second belongs to the held pose.
 *    An initial overlap or a span ending before all contacts is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the independent contacts, level floor and ownership of the release and closing instants.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public drop operation on the same convex cube split at two world attitudes, including the measured lowest vertex of each placed shard.
 * @evidence contracts/development/testing.md#independent-expectations A quarter-turn about world +Z maps the model split at x = 3/8 to a vertical offset of 3/8 metres. Each contact follows sqrt(2 times the initial gap divided by standard gravity).
 */
export function test_motions_entity_prop_fracture_settle(): void {
  const { entity, motion, props }: IStageBlock = stageBlock();
  const rotation: typeof motion.from.rotation = {
    x: 0,
    y: 0,
    z: Math.SQRT1_2,
    w: Math.SQRT1_2,
  };
  const tilted: AutoMovieMotionProp.IRootResult<Link> =
    AutoMovieMotionProp.slide({
      entity,
      motion: { ...motion, from: { ...motion.from, rotation } },
    });
  if (!tilted.success) throw new Error(tilted.fix);
  const split: ReturnType<typeof AutoMovieMotionProp.fracture<Link>> =
    AutoMovieMotionProp.fracture({ ...props, source: tilted.value });
  if (!split.success) throw new Error(split.fix);
  const captured: AutoMovieMotionProp.IFracturePlacement | null =
    split.value.at(4.25);
  if (captured === null) throw new Error("Expected a placed fracture");

  const floor: number = 1;
  const input: AutoMovieMotionProp.IFractureFall = {
    source: split.value,
    end: 5,
    floor,
  };
  const drop: ReturnType<typeof AutoMovieMotionProp.fractureSettle> =
    AutoMovieMotionProp.fractureSettle(input);
  if (!drop.success) throw new Error(drop.fix);
  const { instant, end, contacts, at }: AutoMovieMotionProp.IFractureSettlePlan =
    drop.value;
  const start: number = 4.25;
  const gravity: number = 9.80665;
  const offsets: readonly number[] = [3 / 8, 0];
  const expected: readonly number[] = offsets.map(
    (offset: number): number =>
      start + Math.sqrt((2 * (2 + offset - floor)) / gravity),
  );
  TestValidator.predicate(
    "the release is unchanged and contacts use site order",
    instant.name === "fracture" &&
      instant.time === start &&
      end === 5 &&
      at(start - 1e-9) === null &&
      contacts.length === 2 &&
      contacts.every(
        ({ name, time }, i): boolean =>
          name === "floor-contact" && nclose(time, expected[i]!, 1e-9),
      ),
  );

  const late: number = contacts[0]!.time;
  const early: number = contacts[1]!.time;
  const samples: readonly number[] = [
    8,
    (early + late) / 2,
    start,
    late,
    early - 1e-7,
    early,
    late - 1e-7,
    end,
  ];
  for (const t of samples) {
    const pieces: readonly AutoMovieMotionProp.IFracturePiecePlacement[] | null =
      at(t);
    if (pieces === null) throw new Error("Expected pieces at or after release");
    TestValidator.equals("one pose per original piece", pieces.length, 2);
    for (const [i, piece] of pieces.entries()) {
      const grounded: boolean = t >= contacts[i]!.time;
      const elapsed: number = t - start;
      const y: number = grounded
        ? floor - offsets[i]!
        : 2 - (gravity * elapsed ** 2) / 2;
      const vy: number = grounded ? 0 : -gravity * elapsed;
      TestValidator.predicate(
        `piece ${i} has its independent from-rest or held state at ${t}`,
        piece.shard === captured.shards[i] &&
          vclose(piece.frame.position, { x: 5.5, y, z: -4 }, 1e-9) &&
          qclose(piece.frame.rotation, rotation, 1e-12) &&
          vclose(piece.velocity, { x: 0, y: vy, z: 0 }, 1e-9),
      );
      const placed: IBounds = bounds(
        piece.shard.mesh.positions,
        AutoMovieEngineRigidTransform.preparePoint(piece.frame),
      );
      TestValidator.predicate(
        `piece ${i} clears the floor and touches it on the hold at ${t}`,
        placed.min.y >= floor &&
          (grounded ? nclose(placed.min.y, floor, 1e-9) : placed.min.y > floor),
      );
    }
  }

  const upright: ReturnType<typeof AutoMovieMotionProp.fracture<Link>> =
    AutoMovieMotionProp.fracture(props);
  if (!upright.success) throw new Error(upright.fix);
  for (const [height, time] of [
    [2, start],
    [2 - gravity / 8, 4.75],
  ] as const) {
    const boundary: ReturnType<typeof AutoMovieMotionProp.fractureSettle> =
      AutoMovieMotionProp.fractureSettle({
        source: upright.value,
        floor: height,
        end: 4.75,
      });
    if (!boundary.success) throw new Error(boundary.fix);
    TestValidator.predicate(
      `the exact contact at ${time} belongs to the held state`,
      boundary.value.contacts.length === 2 &&
        boundary.value.contacts.every((cue): boolean => cue.time === time) &&
        boundary.value.at(time)?.every(
          (piece): boolean =>
            nclose(piece.frame.position.y, height, 1e-9) &&
            vclose(piece.velocity, { x: 0, y: 0, z: 0 }, 1e-9),
        ) === true,
    );
  }
  const shortEnd: number = (early + late) / 2;
  for (const [label, override, axis, value] of [
    ["the upper piece misses the span", { end: shortEnd }, "end", shortEnd],
    ["the lower piece starts through the floor", { floor: 2.1 }, "floor", start],
  ] as const) {
    const refused: ReturnType<typeof AutoMovieMotionProp.fractureSettle> =
      AutoMovieMotionProp.fractureSettle({ ...input, ...override });
    TestValidator.predicate(
      label,
      !refused.success &&
        refused.type === "floor" &&
        refused.axis === axis &&
        refused.value === value,
    );
  }
}
