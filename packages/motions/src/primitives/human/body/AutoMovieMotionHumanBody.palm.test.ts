import { AutoMovieGeometryPhysics, AutoMovieGeometryVector3 } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalProfile,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset } from "../../../internal/hand-placement/human-hand/prepareOffset";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { humanFixture } from "../../../internal/test/human/fixtures/humanFixture";
import { MOTION_HUMAN_PEOPLE } from "../../../internal/test/people/MOTION_HUMAN_PEOPLE";

describe("flat palm sockets", (): void => {
  /**
   * A palm bearing on a plane touches it without its heel crossing it.
   *
   * Scenarios:
   *
   * 1. For both hands across the boundary population, the outermost hand
   *    collider along the socket normal reaches the plane at the socket.
   * 2. Resting and gripping hands retain their anatomical landmarks.
   */
  test("places each palm on its hand's support plane", async (): Promise<void> => {
    const local: IAutoMovieRigidTransform = {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    for (const name of Object.keys(MOTION_HUMAN_PEOPLE) as humanFixture.Name[]) {
      const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
      const profile: IAutoMoviePhysicalProfile = body.profile;
      const surfaces: IAutoMovieHumanoidSurfaces.ISurfaces = body.surfaces;
      for (const side of ["Left", "Right"] as const) {
        const socket: IAutoMovieHumanoidSurfaces.IFrame = surfaces.sockets[`palm${side}`];
        const direction: "left" | "right" = side === "Left" ? "left" : "right";
        const flat: IAutoMovieVector3 = prepareOffset(body, direction, "palm", "flat")().point;
        assert.deepEqual(prepareOffset(body, direction, "palm")().point, socket.point);
        assert.deepEqual(prepareOffset(body, direction, "grip")().point, surfaces.sockets[`grip${side}`].point);
        const hand: IAutoMoviePhysicalSegment | undefined = profile.segments.find(
          (segment: IAutoMoviePhysicalSegment): boolean => segment.bone === socket.bone,
        );
        assert.ok(hand);
        let depth: number = -Infinity;
        for (const shape of hand.shapes) {
          const support: IAutoMovieVector3 =
            AutoMovieGeometryPhysics.preparePhysicalShapeSupport(shape)(local, socket.normal);
          depth = Math.max(depth, AutoMovieGeometryVector3.dot(
            AutoMovieGeometryVector3.subtract(support, flat),
            socket.normal,
          ));
        }
        assert.ok(Math.abs(depth) < 1e-9, `${name} ${side} palm depth ${depth} m`);
        const region: IAutoMovieHumanoidSurfaces.IFrame = surfaces.regions[`palm${side}`];
        assert.deepEqual(region.point, socket.point);
        assert.deepEqual(region.normal, socket.normal);
      }
    }
  });
});
