import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanBearingPlane } from "../collider-placement/humanBearingPlane";
import { prepareHumanCollidersReading } from "../collider-distance/prepareHumanCollidersReading";
import { bisectCatchSphereHandOffset } from "./bisectCatchSphereHandOffset";
import { hasCatchSpherePalmCollider } from "./hasCatchSpherePalmCollider";
import { listResolvedBones } from "./listResolvedBones";
import { readCatchSpherePalm } from "./readCatchSpherePalm";

/*
 * The palms of a two-handed catch that take a sphere flat on its surface: the
 * hand parts they are read by, the palm solid's measured support and half
 * breadth, and the capture's own reading of a palm on the sphere (`inspect`).
 * Where the palms go is the catch's goal family (`catchObject`), which the
 * arm planner admits or refuses; nothing here judges it.
 */
/**
 * Calibrate how far the palm stands off a sphere along its normal.
 *
 * A palm without a measured collider has no support.
 */
export function prepareCatchSphereHandSupport(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (radius: number) => number | undefined {
  // Calibrate from the same flat palm used to place the wrist. Starting at
  // the anatomical socket would add its depth to the clearance twice.
  const socket: ReturnType<typeof readCatchSpherePalm> =
    humanBearingPlane(body, readCatchSpherePalm(body, side));
  if (!hasCatchSpherePalmCollider(body, socket)) return (): undefined => undefined;
  const identity: ReturnType<typeof AutoMovieEngineQuaternion.identity> =
    AutoMovieEngineQuaternion.identity();
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  // A transformed palm with the chosen orientation keeps the same signed
  // clearance, so the point is calibrated from the actual local palm solid.
  const { segment } = prepareHumanCollidersReading(body)(
    listResolvedBones([
      {
        bone: socket.bone,
        localRotation: identity,
        worldPosition: zero,
        worldRotation: identity,
      },
    ]),
  );
  return (radius: number): number | undefined =>
    bisectCatchSphereHandOffset(
      (offset: number): number => {
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          socket.point,
          AutoMovieEngineVector3.scale(socket.normal, radius + offset),
        );
        return segment(point, point).distance - radius;
      },
      -radius,
      radius,
    );
}
