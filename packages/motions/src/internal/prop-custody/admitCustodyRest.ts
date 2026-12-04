import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareFrameHumanBone } from "../../internal/action-preparation/prepareFrameHumanBone";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  prepareAssembleHumanPosture,
} from "../body-kinematics/prepareAssembleHumanPosture";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHumanFrame } from "../../authoring/internal/prepareHumanFrame";

/*
 * Admit the displayed bearing site at the placement keys.
 *
 * The fixed site-in-hand transform carries the prop from the displayed
 * entry wrist. Compare the posed site with the target frozen at arrival.
 * Adapted from compose/internal/putDownTargetCheckContact.ts
 * (samchon/automovie eb9a001ca) with the film's site bounds.
 */
export function admitCustodyRest(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<
    IAutoMovieMotionHumanCustody.IPlace,
    "prop" | "side" | "via" | "attitude"
  >,
  target: IAutoMovieMotionFrameTarget,
  arrival: number,
  release: number,
): void {
  const limit: number =
    props.attitude ?? AutoMovieEngineFilmTolerance.SITE_ATTITUDE;
  const hand: ReturnType<typeof prepareFrameHumanBone> =
    prepareFrameHumanBone(context.body, `${props.side}Hand`);
  const site: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
    context,
    {
      target:
        props.via === undefined
          ? { type: "root", entity: props.prop }
          : { type: "site", entity: props.prop, site: props.via },
    },
  )(0);
  const offset: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareRelative(
      hand(context.body.poseResolution.read(context.entry.pose)),
    )(site);
  const read: ReturnType<typeof prepareHumanBeneath> =
    prepareHumanBeneath(context);
  const pose: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(context.body);
  const bearing: IAutoMovieMotionHumanPosture = read(arrival);
  const goal: IAutoMovieRigidTransform = prepareHumanFrame(context, target)(
    (): IAutoMovieMotionHumanPosture => bearing,
  ).at(arrival);
  for (const time of arrival === release ? [arrival] : [arrival, release]) {
    const posture: IAutoMovieMotionHumanPosture =
      time === arrival ? bearing : read(time);
    const achieved: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareCompose(
        hand(context.body.poseResolution.read(pose(posture).pose)),
      )(offset);
    const distance: number = AutoMovieEngineVector3.distance(
      achieved.position,
      goal.position,
    );
    if (distance > AutoMovieEngineFilmTolerance.SITE)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "target",
        value: distance,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: AutoMovieEngineFilmTolerance.SITE,
          unit: "m",
        },
        reason: `the fitted bearing site misses the support at ${time} s`,
        fix: "move the support within reach or use a grip that can seat the prop",
      });
    const degrees: number =
      (AutoMovieEngineQuaternion.angle(achieved.rotation, goal.rotation) * 180) /
      Math.PI;
    if (degrees > limit)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "attitude",
        value: degrees,
        feasible: { kind: "range", minimum: 0, maximum: limit, unit: "deg" },
        reason: `the fitted bearing site exceeds the attitude bound at ${time} s`,
        fix: "use a grip that can seat the prop at the requested attitude or allow a wider turn",
      });
  }
}
