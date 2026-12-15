import { AutoMovieArchetypeSnake } from "@automovie/archetypes";
import { AutoMovieCoreEntity, AutoMovieCoreRigidTransform } from "@automovie/core";
import type { IAutoMovieEntity } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionSnake } from "./AutoMovieMotionSnake";
import { StockChainFixture } from "../../../internal/test/motions/entity/StockChainFixture";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";

const { PLACEMENT, chainHinges, chainLinks, chainRest } = StockChainFixture;

/**
 * Pin that the serpentine pose plays the stock snake archetype on its own
 * hinges.
 *
 * The entity is the archetype's model as the engine lowers it, and the links
 * are its chain, head to tail: the head's link to the first hinge, each hinge
 * to the next, the last to the tail tip. The serpenoid keeps every length, so
 * each hinge of the placed, posed snake stands where the law lays the leading
 * point of the link behind it, with the head held at the snout.
 */
test("the serpentine pose plays its wave on the stock snake archetype's own hinges", (): void => {
  const snake = requireArchetypeFixture(AutoMovieArchetypeSnake.create());
  const length: number = snake.dimensions.length ?? Number.NaN;
  const entity: IAutoMovieEntity = AutoMovieCoreEntity.fromModel(snake);
  const links: number[] = chainLinks(entity, AutoMovieArchetypeSnake.SEGMENTS, length);
  const hinges: string[] = chainHinges(AutoMovieArchetypeSnake.SEGMENTS);
  const wave: AutoMovieMotionSnake.ISerpentine = {
    links,
    wavelength: length / 1.5,
    frequency: 1,
    winding: 40,
  };
  const placement = PLACEMENT;
  const posed = AutoMovieMotionSnake.serpentinePose({ ...wave, entity, hinges, placement, start: 1, end: 4 });
  if (!posed.success) assert.fail(posed.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  const laid = AutoMovieMotionSnake.serpentine(wave);
  if (!laid.success) assert.fail(laid.errors.map(({ path, reason }) => `${path}: ${reason}`).join("\n"));
  const shown = AutoMovieCoreEntity.prepare(entity);
  const rest = chainRest(entity);
  const head = rest.segment1!.position;
  const place = AutoMovieCoreRigidTransform.preparePoint(placement);
  for (const t of [1.3, 2.2, 3.9]) {
    const posedLinks = shown.pose(posed.value.pose(t)).links;
    const frames = laid.value.at(t);
    hinges.forEach((hinge: string, k: number): void => {
      // The hinges turn about +Y, so each keeps its own height at rest.
      const lead = frames[k + 1]!.position;
      const expected = place({ x: head.x + lead.x, y: rest[hinge]!.position.y, z: lead.z });
      const at = posedLinks[hinge]!.position;
      const miss: number = Math.hypot(at.x - expected.x, at.y - expected.y, at.z - expected.z);
      assert.ok(miss <= 1e-9, `${hinge} at ${t} s misses the wave by ${miss} m`);
    });
  }
});
