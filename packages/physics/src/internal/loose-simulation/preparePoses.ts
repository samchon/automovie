import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRigJointMotion } from "@automovie/interface";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IFindingReport } from "../findings/IFindingReport";
import type { ILooseDrive } from "./ILooseDrive";
import type { ILooseJoint } from "./ILooseJoint";
import type { ILooseLock } from "./ILooseLock";
import type { ILoosePose } from "./ILoosePose";
import type { ILooseRelation } from "./ILooseRelation";
import type { IPreparedPoses } from "./IPreparedPoses";
import type { IPreparedRigids } from "./IPreparedRigids";
import { chooseFollower } from "./chooseFollower";
import { coordinatesOfTie } from "./coordinatesOfTie";
import { prepareRelations } from "./prepareRelations";

/**
 * Gather what binds the coordinates of loose joints: couplings, shares, ranges that depend on others,
 * ties that engage and let go, locks and drives.
 *
 * A coordinate that something leads takes part by its known movement and feels nothing.
 */
export function preparePoses(
  report: IFindingReport,
  { bodies, locks: stated, drives: driven }: AutoMoviePhysicsLooseSimulation.IProps,
  { rigids, joints }: Pick<IPreparedRigids, "rigids" | "joints">,
): IPreparedPoses {
  const poses: ILoosePose[] = [];
  const relations: ILooseRelation[] = [];
  const mates: (readonly number[])[] = [];
  const locks: ILooseLock[] = [];
  const known: Map<number, ILoosePose> = new Map();
  // One pass hands each joint to the body that carries it, in the order of the joints.
  const carried: Map<number, ILooseJoint[]> = new Map();
  for (const joint of joints) {
    const index: number = rigids[joint.child]!.index;
    const own: ILooseJoint[] | undefined = carried.get(index);
    if (own) own.push(joint);
    else carried.set(index, [joint]);
  }
  for (const [index, { body, rig, pieces }] of bodies.entries()) {
    const own: readonly ILooseJoint[] | undefined = carried.get(index);
    if (own === undefined) continue;
    const numbers: Int32Array = new Int32Array(rig.coordinates.length).fill(-1);
    for (const { first, freedoms } of own)
      for (
      const [k, { coordinate }] of
      freedoms.entries()
    )
      numbers[coordinate] =
      first + k;
    function isLoose(coordinate: number): boolean {
      return numbers[coordinate] >= 0;
    }
    const plain: ILoosePose = {
      rig,
      numbers,
      still: pieces
        ? pieces.still.slice()
        : Float64Array.from(rig.coordinates, ({ rest }) => rest),
      led: [],
      slack: rig.couplings.flatMap(
        (coupling, number) => (chooseFollower(coupling, isLoose) === null && coordinatesOfTie(coupling).some(isLoose)
          ? [number]
          : []),
      ),
      units: Float64Array.from(rig.coordinates, ({ unit }) => (unit === "deg"
        ? AutoMovieGeometryMath.radians(1)
        : 1)),
    };
    const number: number = poses.length;
    const bound: readonly ILooseRelation[] = prepareRelations(plain, number);
    relations.push(...bound);
    /** Coordinates of which one is pushed by a bound that depends on the others. */
    const groups: (readonly number[])[] = [];
    for (const [coordinate, { by, motion, link }] of rig.coordinates.entries()) {
      if (numbers[coordinate] < 0) continue;
      if (by) groups.push([coordinate, by.coordinate]);
      const { joint, first, count } = rig.links[link];
      const kind: IAutoMovieRigJointMotion = rig.rig.joints![joint].motion;
      if (motion === "twist" && kind.type === "ball")
        groups.push(Array.from({ length: count }, (
        _,
        k,
      ) => first + k));
    }
    /** Coordinates that tell when a tie binds. */
    const tells: number[] = [];
    for (const slack of plain.slack) {
      const coupling = rig.couplings[slack];
      groups.push(coordinatesOfTie(coupling));
      if (coupling.type === "latch") tells.push(coupling.by);
      else if (coupling.type !== "loop")
        tells.push(...(coupling.while ?? []).map(({ coordinate }) => coordinate));
    }
    mates.push(
      ...groups.map((group) => group.map((one) => numbers[one]).filter((one) => one >= 0)).filter((
        { length },
      ) => length > 1),
    );
    const read: ReadonlySet<number> = new Set([
      ...bound.flatMap(({ coordinates }) => coordinates),
      ...groups.filter((group) => group.some((one) => numbers[one] >= 0)).flat(),
      ...tells,
    ]);
    const pose: ILoosePose = {
      ...plain,
      led: [...read].flatMap((coordinate) => {
        const curve = pieces?.coordinates[coordinate];
        return numbers[coordinate] < 0 && curve ? [{ coordinate, curve }] : [];
      }),
    };
    poses.push(pose);
    known.set(body, pose);
  }
  for (const { statement, body, coordinate, during } of stated ?? []) {
    const number: number = known.get(body)?.numbers[coordinate] ?? -1;
    if (number >= 0) locks.push({ statement, number, during });
    else
      report.tell("reference", [statement, body, coordinate], "a coordinate of a loose joint of this request", `Lock ${statement} names coordinate ${coordinate} of body ${body}, which is not moved here. Nothing is locked.`, "Name a coordinate of a joint that is listed as loose.", [statement]);
  }
  const drives: readonly ILooseDrive[] = (driven ?? []).flatMap((
    drive,
  ): readonly ILooseDrive[] => {
    const { body, coordinate, during, wanted, raising, lowering, yields } = drive;
    const pose: ILoosePose | undefined = known.get(body);
    const number: number = pose?.numbers[coordinate] ?? -1;
    if (!pose || number < 0) {
      report.tell("reference", [body, coordinate], "a coordinate of a loose joint of this request", `Coordinate ${coordinate} of body ${body} is driven and is not moved here. The drive is left out.`, "Name a coordinate of a joint that is listed as loose.");
      return [];
    }
    if (raising === Infinity || lowering === Infinity)
      report.tell("missing", [body, coordinate], "the strength of a driven coordinate", `Nobody states what coordinate ${coordinate} of body ${body} can exert. It follows its played motion with any strength.`, "State `strength` of the coordinate, where it shall give way.");
    return [{ number, during, wanted, raising, lowering, yields, unit: pose.units[coordinate] }];
  });
  return { poses, relations, locks, drives, mates };
}
