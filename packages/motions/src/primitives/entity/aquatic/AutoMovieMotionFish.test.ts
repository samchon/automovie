import { AutoMovieArchetypeFish } from "@automovie/archetypes";
import { AutoMovieCoreEntity, AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieEntity } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionFish } from "./AutoMovieMotionFish";
import { StockChainFixture } from "../../../internal/test/motions/entity/StockChainFixture";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

const { PLACEMENT, chainHinges, chainLinks } = StockChainFixture;

/**
 * Pin that the body-and-tail pose plays the stock fish archetype on its own
 * hinges.
 *
 * The links are the lowered rig's chain, the last running to the caudal fin's
 * tip. A subcarangiform envelope, zero at the head and growing toward the
 * tail, turns every link of the placed, posed fish along the law's own link
 * behind each hinge, within the archetype's bend.
 */
test("the body-and-tail pose plays its wave on the stock fish archetype's own hinges", (): void => {
  const fish = requireArchetypeFixture(AutoMovieArchetypeFish.create());
  const length: number = fish.dimensions.length ?? Number.NaN;
  const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(fish);
  const links: number[] = chainLinks(entity, AutoMovieArchetypeFish.SEGMENTS, length);
  const hinges: string[] = chainHinges(AutoMovieArchetypeFish.SEGMENTS);
  const wave: AutoMovieMotionFish.IBodyTail = {
    links,
    wavelength: length,
    frequency: 3,
    amplitude: (distance: number): number => 0.1 * length * (distance / length) ** 2,
  };
  const placement = PLACEMENT;
  const posed = AutoMovieMotionFish.bodyTailPose({ ...wave, entity, hinges, placement, start: 1, end: 4 });
  if (!posed.success) assert.fail(posed.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  const laid = AutoMovieMotionFish.bodyTail(wave);
  if (!laid.success) assert.fail(laid.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  const shown = AutoMovieCoreEntity.prepare(entity);
  for (const t of [1.1, 2.45, 3.7]) {
    const pose = posed.value.pose(t);
    const posedLinks = shown.pose(pose).links;
    const frames = laid.value.at(t);
    hinges.forEach((hinge: string, k: number): void => {
      const back = AutoMovieCoreQuaternion.rotateVector(posedLinks[hinge]!.rotation, { x: 1, y: 0, z: 0 });
      const expected = AutoMovieCoreQuaternion.rotateVector(
        placement.rotation,
        AutoMovieCoreQuaternion.rotateVector(frames[k + 1]!.rotation, { x: 0, y: 0, z: -1 }),
      );
      const miss: number = Math.hypot(back.x - expected.x, back.y - expected.y, back.z - expected.z);
      assert.ok(miss <= 1e-9, `${hinge} at ${t} s turns off the wave by ${miss}`);
      assert.ok(Math.abs(pose.travels[hinge]!) <= 45, `${hinge} at ${t} s: ${pose.travels[hinge]}`);
    });
  }
  const refused = AutoMovieMotionFish.bodyTailPose({
    ...wave,
    entity,
    hinges: [],
    placement,
    start: 1,
    end: 1,
  });
  assert.equal(refused.success, false);
  assert.deepEqual(refused.errors.map(({ cause }) => cause), ["clock", "links"]);
  for (const time of [0, 1, 2])
    assert.deepEqual(refused.value.pose(time), { root: placement, links: {}, travels: {} });
});
