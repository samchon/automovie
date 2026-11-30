import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Attach the existing axis and optional collider probes to a completed arm
 * chain. The chain must be the actual FK of this setup and instant's frame.
 * Parameter setup: The unchanged rig metadata and body measurements.
 * Parameter at: The current frame carrying the fingertip and surface probe offsets.
 * Parameter chain: The completed world joint positions and segment rotations.
 * Parameter surface: Whether to include collider probes after the eight axis
 * probes.
 * Returns: The chain with the same ordered world probes as full arm placement.
 */
export function placeHumanArmGeometry(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
  at: IAutoMovieMotionHumanArmGeometry.IFrame,
  chain: Omit<IAutoMovieMotionHumanArmGeometry.IPlaced, "probes">,
  surface: boolean,
): IAutoMovieMotionHumanArmGeometry.IPlaced {
  const {
    shoulder: pu,
    elbow: pl,
    upper: wu,
    lower: wl,
    wrist: ph,
    hand: wh,
  }: Omit<IAutoMovieMotionHumanArmGeometry.IPlaced, "probes"> = chain;
  const tip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    ph,
    AutoMovieEngineQuaternion.rotateVector(wh, at.tip),
  );
  const m: IAutoMovieMotionHumanArmGeometry.ISetup["body"]["measure"] =
    setup.body.measure;
  const probes: (readonly [IAutoMovieVector3, number])[] = [
    [AutoMovieEngineVector3.lerp(pu, pl, 0.5), m.upperArmRadius],
    [
      AutoMovieEngineVector3.lerp(pu, pl, 0.8),
      (m.upperArmRadius + m.forearmRadius) / 2,
    ],
    [pl, m.forearmRadius],
    [AutoMovieEngineVector3.lerp(pl, ph, 1 / 3), m.forearmRadius * 0.9],
    [AutoMovieEngineVector3.lerp(pl, ph, 2 / 3), m.forearmRadius * 0.8],
    [ph, m.forearmRadius * 0.7],
    [AutoMovieEngineVector3.lerp(ph, tip, 0.5), m.forearmRadius * 0.6],
    [tip, m.forearmRadius * 0.4],
  ];
  if (surface)
    for (let i: number = 0; i < at.surface.length; ++i) {
      const owner: PlaceHumanArmGeometryOwner = at.owners[i]!;
      const origin: IAutoMovieVector3 =
        owner === "upper" ? pu : owner === "lower" ? pl : ph;
      const rotation: IAutoMovieQuaternion =
        owner === "upper" ? wu : owner === "lower" ? wl : wh;
      // The rotated offset is a fresh vector (`rotateVector`), so the joint
      // is added into it, `origin + offset` as `AutoMovieEngineVector3.add`
      // reads it, with no second record per probe.
      const p: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        rotation,
        at.surface[i]!,
      );
      p.x = origin.x + p.x;
      p.y = origin.y + p.y;
      p.z = origin.z + p.z;
      probes.push([p, 0]);
    }
  return {
    probes,
    shoulder: pu,
    elbow: pl,
    upper: wu,
    lower: wl,
    wrist: ph,
    hand: wh,
  };
}

/*
 * The alternatives of `PlaceHumanArmGeometryOwner`'s site.
 */
type PlaceHumanArmGeometryOwner = "upper" | "lower" | "hand";
