import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieArchetypeDog,
  AutoMovieArchetypeQuadruped,
  AutoMovieArchetypeQuadrupedEntity,
} from "@automovie/archetypes";
import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieEngineEntity,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieQuadrupedLink,
  IAutoMovieEntity,
  IAutoMovieMotionHumanVerdicts,
  IAutoMovieMotionLegged,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionEntityVerdicts, AutoMovieMotionLegged } from "../index";

describe("legged postures sit", () => {
  /**
   * A stock dog's seated supports through the published entity plan.
   *
   * Scenarios:
   *
   * 1. Both hind paw centres keep their standing footprints through descent,
   *    hold and rise. During the hold, the haunches touch the level floor and
   *    do not move. A stock animal contributes its own bearing surface.
   * 2. The public entity audit reads the actual model solids through descent,
   *    hold and rise. The hind tibiae clear the ground in the interior of the
   *    rise and at the seated and standing keys. Reading the same film second
   *    again gives the same contact after intervening reads out of order.
   * 3. Missing pelvis geometry and equal-time keys refuse at preparation.
   * 4. Terrain with valid paw plants and no height for the pelvis refuses
   *    during preparation and names the unsupported ground query.
   *
   * @evidence contracts/development/testing.md#behavioral-verification Reads the public legged plan through the prepared entity and audits the placed figure.
   * @evidence contracts/development/testing.md#independent-expectations Uses the stock rig's resting paw positions and the authored level floor as the seated support witnesses.
   * @evidence contracts/development/common.md#meaningful-documentation Names the paw and pelvis supports, the supported phase and the preparation refusals.
   */
  test("A stock dog's seated supports through the published entity plan", () => {
    const dog = AutoMovieArchetypeDog.create({ cohort: "pet", mass: 22 }, 43);
    const entity = AutoMovieArchetypeQuadrupedEntity.of(dog, { pelvis: true });
    const prepared = AutoMovieEngineEntity.prepare(entity);
    const rest = prepared.pose({
      root: {
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieEngineQuaternion.identity(),
      },
      links: {},
      travels: {},
    });
    const table = AutoMovieArchetypeQuadruped.species(dog).table;
    const body: IAutoMovieMotionLegged.IBody = {
      withers: dog.dimensions.withersHeight!,
      hip: rest.links.leftHindFemur.position.y,
      mass: dog.properties.mass,
    };
    const keys = [
      { time: 0.75, posture: "stand", stop: true },
      { time: 3.75, posture: "sit", turns: { tail: [65, 0, 0] }, stop: true },
      { time: 5.25, posture: "sit", turns: { tail: [65, 0, 0] }, stop: true },
      { time: 8.25, posture: "stand", stop: true },
    ] as const;
    const result = AutoMovieMotionLegged.pose({ entity, table, body, keys });
    if (!result.success)
      throw new Error(`Sit refused: ${result.axis} ${String(result.value)} ${result.reason}`);
    const plan = result.value;
    function frame(t: number): IAutoMovieEntity.IPosed<AutoMovieQuadrupedLink, string> {
      return prepared.pose(plan.pose(t));
    }

    const seated: IAutoMovieVector3 = frame(3.75).effectors.haunches!.position;
    assert.ok(rest.effectors.haunches!.position.y > 0.1 &&
        nclose(seated.y, 0, AutoMovieEngineFilmTolerance.RIGID), "the hindquarters descend from standing to the actual floor");
    for (const t of [8.25, 2.25, 5.25, 0.75, 6.75, 4.5, 3.75]) {
      const { effectors } = frame(t);
      for (const id of ["leftHind", "rightHind"] as const)
        assert.ok(vclose(effectors[id]!.position, rest.effectors[id]!.position, AutoMovieEngineFilmTolerance.RIGID), `hind paw ${id} keeps its source footprint at ${t}`);
      if (t >= 3.75 && t <= 5.25)
        assert.ok(vclose(effectors.haunches!.position, seated, AutoMovieEngineFilmTolerance.RIGID), `the haunches hold their bearing point at ${t}`);
    }
    const report = AutoMovieMotionEntityVerdicts.read({
      subject: dog.id,
      plan,
      model: dog,
      shapes: dog.shapes(),
      stances: [
        { effector: "leftHind", start: 0.75, end: 8.25 },
        { effector: "rightHind", start: 0.75, end: 8.25 },
        { effector: "haunches", start: 3.75, end: 5.25 },
      ],
    });
    const firstFloor: IAutoMovieMotionHumanVerdicts.IFinding | undefined =
      report.findings.find(
        (finding: IAutoMovieMotionHumanVerdicts.IFinding): boolean =>
          finding.check === "floor",
      );
    let witness: string = "";
    if (firstFloor !== undefined) {
      const floorFrame: Readonly<Record<AutoMovieQuadrupedLink, IAutoMovieRigidTransform>> =
        frame(firstFloor.time).links;
      const heights: number[] = [
        floorFrame.leftHindFemur.position.y,
        floorFrame.leftHindTibia.position.y,
        floorFrame.leftHindCannon.position.y,
        floorFrame.leftHindPastern.position.y,
      ];
      witness = ` (left hind joint heights at ${firstFloor.time} s ${heights.join(", ")})`;
    }
    assert.ok(report.clean, `seated take audit ${JSON.stringify(report.findings)}${witness}`);

    const noSeat = AutoMovieMotionLegged.pose({
      entity: {
        ...entity,
        effectors: entity.effectors.filter(
          (effector) => effector.kind !== "pelvis",
        ),
      },
      table,
      body,
      keys,
    });
    assert.ok(!noSeat.success && noSeat.axis === "entity.effectors", "a sit requests a real pelvis contact");
    const coincident = AutoMovieMotionLegged.pose({
      entity,
      table,
      body,
      keys: [keys[0], { ...keys[1], time: keys[0].time }],
    });
    assert.ok(!coincident.success && coincident.axis === "keys[1].time", "coincident keys refuse");
    const noGroundUnderSeat = AutoMovieMotionLegged.pose({
      entity,
      table,
      body,
      keys,
      ground: {
        sample: (): { height: number; normal: null } => ({
          height: 0,
          normal: null,
        }),
        height: (): number => {
          throw new Error("Terrain ends behind the paws.");
        },
      },
    });
    assert.ok(!noGroundUnderSeat.success && noGroundUnderSeat.axis === "ground" &&
        noGroundUnderSeat.reason.includes("Terrain ends behind the paws"), "a seated pelvis also needs a ground height");
  });
});
