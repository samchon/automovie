import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieVector3, AutoMovieHumanSide } from "@automovie/interface";
import { GET_UP_POSES } from "../../floor-support/recovery/GET_UP_POSES";

import type { ITree as ITreeLimbsTree } from "../tree-limbs/ITree";
import type { IHold as ITreeClimbRouteHold } from "./IHold";
import type { IStance as ITreeClimbRouteStance } from "./IStance";
import { refusal as treeLimbsRefusal } from "../tree-limbs/refusal";
import { walkHeights as treeClimbRouteFormsWalkHeights } from "../tree-climb-route-forms/walkHeights";
import type { IBranch as ITreeLimbsBranch } from "../tree-limbs/IBranch";
import { HOLDS as TREE_CLIMB_ROUTE_FORMS_HOLDS } from "../tree-climb-route-forms/HOLDS";
import { on as treeLimbsOn } from "../tree-limbs/on";
import { STEPS as TREE_CLIMB_ROUTE_FORMS_STEPS } from "../tree-climb-route-forms/STEPS";
import { HUG as TREE_CLIMB_ROUTE_FORMS_HUG } from "../tree-climb-route-forms/HUG";
import { SPLAY as TREE_CLIMB_ROUTE_FORMS_SPLAY } from "../tree-climb-route-forms/SPLAY";
import { face as treeLimbsFace } from "../tree-limbs/face";
import { HOOK as TREE_CLIMB_ROUTE_FORMS_HOOK } from "../tree-climb-route-forms/HOOK";
import { BRANCH_TRANSFER as TREE_CLIMB_ROUTE_FORMS_BRANCH_TRANSFER } from "../tree-climb-route-forms/BRANCH_TRANSFER";

/*
 * A tree climb's stances on staged points of the tree, one hand or foot moving
 * at a time: the route up grips the lowest branch from the ground, walks the
 * feet up the bole, hooks a heel over the branch and stands on it, then for
 * each higher branch moves the hands up to the next hold and steps the feet up;
 * the descent replays it reversed. Every stance is checked against the
 * branches' loads with the body's weight shared evenly by its bearing
 * contacts.
 */

/**
 * The stances from the ground to standing on a branch, before expansion.
 * Parameter body: The canonical motion body.
 * Parameter tree: The tree.
 * Parameter ground: The feet's standing holds at the start.
 * Parameter toward: Unit horizontal from the bole's axis toward the climber.
 * Parameter top: The branch stood on at the end.
 * Returns: The stances.
 * If the lowest branch is beyond the standing reach or
 * the branch does not exist.
 */
export function up(
  body: IAutoMovieMotionHumanBody,
  tree: ITreeLimbsTree,
  ground: readonly ITreeClimbRouteHold[],
  toward: IAutoMovieVector3,
  top: number,
): ITreeClimbRouteStance[] {
  if (top < 0 || top >= tree.branches.length)
    throw treeLimbsRefusal(
      "branch",
      top,
      `the tree has branches 0 to ${tree.branches.length - 1}`,
    );
  const measure: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const WALK: readonly [number, number] =
    treeClimbRouteFormsWalkHeights(measure);
  const lowest: ITreeLimbsBranch = tree.branches[0]!;
  const reach: number =
    measure.shoulderHeight + measure.upperArm + measure.forearm;
  const height: number = lowest.root.y - tree.bole.foot.y;
  if (height > reach)
    throw treeLimbsRefusal(
      "branch",
      0,
      `the lowest branch is ${height.toFixed(3)} m up, beyond the ${reach.toFixed(3)} m standing reach`,
    );
  // The climber faces the bole: their right is to the right of -toward.
  // A lowest branch that runs more along that facing than across it (one
  // pointing at the climber) is climbed facing across it, as a horizontal
  // bar orthogonal to the body is (`across`): the climber's right then
  // runs along the branch, so every hold is sided by that facing.
  const facing: IAutoMovieVector3 = { x: toward.z, y: 0, z: -toward.x };
  const along: boolean =
    Math.abs(AutoMovieEngineVector3.dot(lowest.direction, facing)) <
    Math.SQRT1_2;
  const right: IAutoMovieVector3 = along
    ? AutoMovieEngineVector3.scale(lowest.direction, -1)
    : facing;
  function sided(
    branch: ITreeLimbsBranch,
    pair: readonly [number, number],
  ): Record<AutoMovieHumanSide, number> {
    return AutoMovieEngineVector3.dot(branch.direction, right) >= 0
      ? { left: pair[0], right: pair[1] }
      : { left: pair[1], right: pair[0] };
  }
  function grip(branch: ITreeLimbsBranch, side: AutoMovieHumanSide): ITreeClimbRouteHold {
    const out: number = sided(branch, TREE_CLIMB_ROUTE_FORMS_HOLDS)[side];
    return {
      part: `${side}Hand`,
      kind: "grip",
      key: `${side}Hand@b${branch.index}`,
      point: treeLimbsOn(branch, out, 0),
      normal: { x: 0, y: 1, z: 0 },
      branch: { index: branch.index, out },
    };
  }
  function stand(branch: ITreeLimbsBranch, side: AutoMovieHumanSide): ITreeClimbRouteHold {
    const out: number = sided(branch, TREE_CLIMB_ROUTE_FORMS_STEPS)[side];
    return {
      part: `${side}Foot`,
      kind: "bear",
      key: `${side}Foot@b${branch.index}`,
      point: treeLimbsOn(branch, out, 1),
      normal: { x: 0, y: 1, z: 0 },
      branch: { index: branch.index, out },
    };
  }
  function bole(
    side: AutoMovieHumanSide,
    height: number,
    hand: boolean,
  ): ITreeClimbRouteHold {
    const aside: number =
      (side === "right" ? 1 : -1) *
      (hand ? TREE_CLIMB_ROUTE_FORMS_HUG : TREE_CLIMB_ROUTE_FORMS_SPLAY);
    const point: IAutoMovieVector3 = treeLimbsFace(
      tree,
      height,
      toward,
      aside,
    );
    return {
      part: `${side}${hand ? "Hand" : "Foot"}`,
      kind: hand ? "grip" : "bear",
      key: `${side}${hand ? "Hand" : "Foot"}@bole${height.toFixed(3)}`,
      point,
      normal: AutoMovieEngineVector3.normalize({
        x: point.x - tree.bole.foot.x,
        y: 0,
        z: point.z - tree.bole.foot.z,
      }),
    };
  }
  // Standing on branch k the hands take the next branch, unless its grips
  // lie further round or out than an arm from the feet; then they hug the
  // bole at shoulder height.
  const arm: number = measure.upperArm + measure.forearm;
  function hands(k: number): ITreeClimbRouteHold[] {
    const next: ITreeLimbsBranch | undefined = tree.branches[k + 1];
    const feet: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
      stand(tree.branches[k]!, "left").point,
      stand(tree.branches[k]!, "right").point,
    )(0.5);
    const grips: ITreeClimbRouteHold[] =
      next === undefined ? [] : [grip(next, "left"), grip(next, "right")];
    if (
      grips.length > 0 &&
      grips.every(
        (hold: ITreeClimbRouteHold): boolean =>
          Math.hypot(hold.point.x - feet.x, hold.point.z - feet.z) <= arm,
      )
    )
      return grips;
    const at: number =
      tree.branches[k]!.root.y - tree.bole.foot.y + measure.shoulderHeight;
    return [bole("left", at, true), bole("right", at, true)];
  }
  const left: ITreeClimbRouteHold = ground.find(
    (hold: ITreeClimbRouteHold): boolean => hold.part === "leftFoot",
  )!;
  const rightFoot: ITreeClimbRouteHold = ground.find(
    (hold: ITreeClimbRouteHold): boolean => hold.part === "rightFoot",
  )!;
  // The route onto a branch climbed facing across it: the feet step one at
  // a time from where they stand to under the branch beside its root, the
  // bar a hand's length ahead of the shoulders' plane (provisional: a
  // pull-up's bar just ahead of the face), the hands take it side by side,
  // the left heel hooks over it with the right foot still on the floor, so
  // three contacts bear throughout, and the body stands on it. No step on
  // the bole: it stands to the climber's side.
  function across(from: ITreeClimbRouteHold, to: ITreeClimbRouteHold): ITreeClimbRouteStance[] {
    // At yaw zero the body faces +Z and its anatomical right is -X.
    const ahead: IAutoMovieVector3 = { x: right.z, y: 0, z: -right.x };
    const under: IAutoMovieVector3 = treeLimbsOn(
      lowest,
      (TREE_CLIMB_ROUTE_FORMS_HOLDS[0] + TREE_CLIMB_ROUTE_FORMS_HOLDS[1]) / 2,
      0,
    );
    const centre: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      { x: under.x, y: from.point.y, z: under.z },
      ahead,
      -measure.hand,
    );
    function placed(hold: ITreeClimbRouteHold, side: AutoMovieHumanSide): ITreeClimbRouteHold {
      return {
        ...hold,
        key: `${hold.key}@across`,
        point: AutoMovieEngineVector3.addScaled(
          centre,
          right,
          (side === "right" ? 1 : -1) * TREE_CLIMB_ROUTE_FORMS_SPLAY,
        ),
      };
    }
    const leftFloor: ITreeClimbRouteHold = placed(from, "left");
    const rightFloor: ITreeClimbRouteHold = placed(to, "right");
    const grips: ITreeClimbRouteHold[] = [grip(lowest, "left"), grip(lowest, "right")];
    // The steps on the bole are on its face toward where the climber now
    // stands, under the grip.
    const facingBole: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      x: centre.x - tree.bole.foot.x,
      y: 0,
      z: centre.z - tree.bole.foot.z,
    });
    function step(side: AutoMovieHumanSide, height: number): ITreeClimbRouteHold {
      const point: IAutoMovieVector3 = treeLimbsFace(
        tree,
        height,
        facingBole,
        (side === "right" ? 1 : -1) * TREE_CLIMB_ROUTE_FORMS_SPLAY,
      );
      return {
        part: `${side}Foot`,
        kind: "bear",
        key: `${side}Foot@bole${height.toFixed(3)}@across`,
        point,
        normal: AutoMovieEngineVector3.normalize({
          x: point.x - tree.bole.foot.x,
          y: 0,
          z: point.z - tree.bole.foot.z,
        }),
      };
    }
    return [
      { holds: [from, to], event: "floor", prefer: GET_UP_POSES.stood },
      {
        holds: [leftFloor, to],
        event: "stepLeft",
        prefer: GET_UP_POSES.stood,
      },
      {
        holds: [leftFloor, rightFloor],
        event: "stepRight",
        prefer: GET_UP_POSES.stood,
      },
      { holds: [leftFloor, rightFloor, ...grips], event: "grip" },
      {
        holds: [step("left", WALK[0]), step("right", WALK[1]), ...grips],
        event: "walkUp",
      },
      // The heel hooks at the near foothold, by the root and the hands,
      // the nearest of the branch's top a heel lifted from the bole reaches.
      {
        holds: [
          {
            ...stand(lowest, "left"),
            key: `leftFoot@b${lowest.index}@hook`,
            point: treeLimbsOn(lowest, TREE_CLIMB_ROUTE_FORMS_STEPS[0], 1),
            branch: {
              index: lowest.index,
              out: TREE_CLIMB_ROUTE_FORMS_STEPS[0],
            },
          },
          step("right", WALK[1]),
          ...grips,
        ],
        event: "hook",
        prefer: TREE_CLIMB_ROUTE_FORMS_HOOK,
      },
      {
        holds: [stand(lowest, "left"), stand(lowest, "right"), ...hands(0)],
        event: "stand0",
        // The feet arrive while the hands still grip this branch. Keep the
        // climber folded until the hands can move up to standing height.
        approach: TREE_CLIMB_ROUTE_FORMS_BRANCH_TRANSFER,
        prefer: GET_UP_POSES.stood,
      },
    ];
  }
  const stances: ITreeClimbRouteStance[] = along
    ? across(left, rightFoot)
    : [
        {
          holds: [left, rightFoot],
          event: "floor",
          prefer: GET_UP_POSES.stood,
        },
        {
          holds: [
            left,
            rightFoot,
            grip(lowest, "left"),
            grip(lowest, "right"),
          ],
          event: "grip",
        },
        {
          holds: [
            bole("left", WALK[0], false),
            bole("right", WALK[1], false),
            grip(lowest, "left"),
            grip(lowest, "right"),
          ],
          event: "walkUp",
        },
        {
          holds: [
            stand(lowest, "left"),
            bole("right", WALK[1], false),
            grip(lowest, "left"),
            grip(lowest, "right"),
          ],
          event: "hook",
          prefer: TREE_CLIMB_ROUTE_FORMS_HOOK,
        },
        {
          holds: [stand(lowest, "left"), stand(lowest, "right"), ...hands(0)],
          event: "stand0",
          prefer: GET_UP_POSES.stood,
        },
      ];
  for (let k: number = 1; k <= top; k++) {
    const branch: ITreeLimbsBranch = tree.branches[k]!;
    const below: ITreeLimbsBranch = tree.branches[k - 1]!;
    stances.push({
      holds: [stand(branch, "left"), stand(below, "right"), ...hands(k - 1)],
      event: `step${k}`,
    });
    stances.push({
      holds: [stand(branch, "left"), stand(branch, "right"), ...hands(k)],
      event: `stand${k}`,
      prefer: GET_UP_POSES.stood,
    });
  }
  return stances;
}
