import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanObstacle,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanObject } from "./AutoMovieMotionHumanObject";

const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/** cord hangs a soft cord from its owner's named span and carries its material. */
test("object cord builds a soft cord prop on the owner's span", (): void => {
  const owner = { subject: "frame", frame: ORIGIN } as unknown as IAutoMovieMotionHumanProp;
  const cord = AutoMovieMotionHumanObject.cord("sling", {
    subject: "rope",
    owner,
    mass: 0.4,
    length: 1.2,
    radius: 0.008,
    contact: {},
  } as never);
  assert.equal(cord.subject, "rope");
  const soft = cord.soft as unknown as { type?: string; owner?: string; span?: string; mass?: number };
  assert.equal(soft.type, "cord");
  assert.equal(soft.owner, "frame");
  assert.equal(soft.span, "sling");
  assert.equal(soft.mass, 0.4);
  assert.deepEqual(cord.frame, ORIGIN);
});

/** articulateSite prefers the explicit site reader over the articulation companion. */
test("object articulateSite selects the explicit reader before the articulation site", (): void => {
  const explicit = (): never => {
    throw new Error("explicit");
  };
  const companion = (): never => {
    throw new Error("companion");
  };
  const prop = {
    articulateSite: explicit,
    articulate: { site: companion },
  } as unknown as Pick<IAutoMovieMotionHumanProp, "articulate" | "articulateSite">;
  assert.equal(AutoMovieMotionHumanObject.articulateSite(prop), explicit);
  assert.equal(
    AutoMovieMotionHumanObject.articulateSite({
      articulate: { site: companion },
    } as unknown as Pick<IAutoMovieMotionHumanProp, "articulate" | "articulateSite">),
    companion,
  );
  assert.equal(
    AutoMovieMotionHumanObject.articulateSite({} as Pick<IAutoMovieMotionHumanProp, "articulate" | "articulateSite">),
    undefined,
  );
});

/** prepareBlocking refuses the first obstacle a body cannot pass along its path. */
test("object prepareBlocking names the solid obstacle blocking a straight floor path", (): void => {
  const obstacle: IAutoMovieMotionHumanObstacle = {
    subject: "wall",
    footprint: [
      { x: -1, y: 0, z: 2 },
      { x: 1, y: 0, z: 2 },
      { x: 1, y: 0, z: 3 },
      { x: -1, y: 0, z: 3 },
    ],
    bottom: 0,
    top: 2.4,
  };
  const blocking = AutoMovieMotionHumanObject.prepareBlocking([obstacle], {
    breadth: 0.5,
    height: 1.7,
  });
  const block = blocking({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 5 });
  assert.ok(block !== null);
  assert.equal(block.subject, "wall");
  assert.ok(Math.abs(block.at.z - 2) <= 1e-9, `${block.at.z}`);
  assert.ok(Math.abs(block.distance - 2) <= 1e-9);
  assert.equal(blocking({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }), null);
});

/** prepareHeld fits a prop from two fixed offsets and displayed hand frames. */
test("object prepareHeld places the prop so both grips keep their offsets", (): void => {
  const offset = (x: number): IAutoMovieRigidTransform => ({
    position: { x, y: 0, z: 0 },
    rotation: AutoMovieCoreQuaternion.identity(),
  });
  const fit = AutoMovieMotionHumanObject.prepareHeld(offset(-0.2), offset(0.2));
  const handA = (x: number, z: number): IAutoMovieRigidTransform => ({
    position: { x, y: 1, z },
    rotation: AutoMovieCoreQuaternion.identity(),
  });
  const handB = (x: number, z: number): IAutoMovieRigidTransform => ({
    position: { x, y: 1, z },
    rotation: AutoMovieCoreQuaternion.identity(),
  });
  const first: IAutoMovieRigidTransform = fit(handA(-0.2, 1), handB(0.2, 1));
  const shifted: IAutoMovieRigidTransform = fit(handA(-0.2, 2), handB(0.2, 2));
  assert.ok(Math.abs(first.position.x) <= 1e-9);
  assert.ok(Math.abs(first.position.z - 1) <= 1e-9);
  assert.ok(Math.abs(shifted.position.z - 2) <= 1e-9);
  const moved: IAutoMovieRigidTransform = fit(handA(-0.5, 1), handB(0.5, 1));
  assert.ok(Math.abs(first.position.y - moved.position.y) <= 1e-9);
});
