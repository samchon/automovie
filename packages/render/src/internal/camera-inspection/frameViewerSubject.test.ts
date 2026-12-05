import { assert, test } from "../../../../../test/src/support/unit";
import type {
  IAutoMovieRenderViewerSubjectBounds,
  IAutoMovieRenderViewerSubjectPose,
} from "../../index";
import { frameViewerSubject } from "./frameViewerSubject";

test("frames the subject's bounding sphere from its box center", (): void => {
  /** Tolerance of the closed-form positions, metres. */
  const POSITION_TOLERANCE: number = 1e-9;

  const bounds: IAutoMovieRenderViewerSubjectBounds = {
    min: { x: 1, y: 2, z: 3 },
    max: { x: 3, y: 4, z: 5 },
  };
  const distance: number = Math.sqrt(3) * 2 * 1.25;
  const lens: { fovDeg: number; aspect: number } = { fovDeg: 60, aspect: 1 };
  const front: IAutoMovieRenderViewerSubjectPose = frameViewerSubject(
    bounds,
    { id: "front", azimuthDeg: 0, elevationDeg: 0, distanceFactor: 1.25 },
    lens,
  );
  const top: IAutoMovieRenderViewerSubjectPose = frameViewerSubject(
    bounds,
    { id: "top", azimuthDeg: 0, elevationDeg: 90, distanceFactor: 1.25 },
    lens,
  );
  assert.deepEqual(front.target, { x: 2, y: 3, z: 4 }, "front target");
  assert.deepEqual(top.target, { x: 2, y: 3, z: 4 }, "top target");
  assert.equal(
    Math.abs(front.position.x - 2) < POSITION_TOLERANCE &&
      Math.abs(front.position.y - 3) < POSITION_TOLERANCE &&
      Math.abs(front.position.z - (4 + distance)) < POSITION_TOLERANCE,
    true,
    "front stands on +Z",
  );
  assert.equal(
    Math.abs(top.position.x - 2) < POSITION_TOLERANCE &&
      Math.abs(top.position.y - (3 + distance)) < POSITION_TOLERANCE &&
      Math.abs(top.position.z - 4) < POSITION_TOLERANCE,
    true,
    "top stands on +Y",
  );
});
