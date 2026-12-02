import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanTouch,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { poseBones } from "../../posture/internal/poseBones";

/*
 * A touch's hold of a prop affordance that declares a grip (a rail's bar, a
 * handle): the hand takes it as a grip does (`AutoMovieMotionHumanGrip.on`),
 * with the grasp chosen for the affordance and the digits closed on its
 * solids. The hand reaches the site by `ready` (also `strokeStart`), holds it
 * for the touch's `hold` seconds and lets go at `relax` (also `strokeEnd`),
 * the arm back at its entry angles by the end. The prop is not taken, so its
 * grip window does not carry it and a fixed rail stays where it stands. On an
 * affordance with a declared length the hand takes it at the point nearest
 * its shoulder on the span a hand fits, as a rail catch does
 * (`environmentRailCatch`). Any other hold, on a person or on a site with no
 * grip, is the social touch's resting hand.
 * Parameter context: The touch's context.
 * Parameter side: The touching hand.
 * Parameter hold: Seconds the hand holds.
 * Returns: The plan, or undefined when the touch is not such a hold.
 */
export function touchGrip(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams>,
  side: AutoMovieHumanSide,
  hold: number,
): IAutoMovieMotionHumanActionPlan | undefined {
  const p: IAutoMovieMotionHumanTouch.IParams = context.params;
  if (
    p.kind !== "hold" ||
    p.target.kind !== "prop" ||
    p.target.point === undefined ||
    p.prop !== undefined ||
    p.other !== undefined
  )
    return undefined;
  const subject: string = p.target.subject;
  const point: string = p.target.point;
  const reader: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const affordance: IAutoMovieAffordance | undefined =
    reader.prop.affordances?.find(
      (a: IAutoMovieAffordance): boolean => a.id === point,
    );
  if (affordance?.grip === undefined) return undefined;

  // Where along a long affordance the hand takes it: nearest the shoulder.
  const body = context.body;
  const shoulder: IAutoMovieVector3 = poseBones(body, context.entry.pose)[AutoMovieEngineBoneIndex[`${side}UpperArm`]]!.worldPosition;
  const world: IAutoMovieRigidTransform = reader.frame(context.offset);
  const middle: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    world.position,
    AutoMovieEngineQuaternion.rotateVector(
      world.rotation,
      affordance.frame.translation,
    ),
  );
  const length: number = affordance.length ?? 0;
  let along: number | undefined;
  let site: IAutoMovieVector3 = middle;
  if (length > 0) {
    const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.multiply(
        world.rotation,
        affordance.frame.rotation,
      ),
      { x: 1, y: 0, z: 0 },
    );
    const half: number = Math.max(0, (length - body.measure.handBreadth) / 2);
    const axial: number = Math.max(
      -half,
      Math.min(
        half,
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(shoulder, middle),
          axis,
        ),
      ),
    );
    along = 0.5 + axial / length;
    site = AutoMovieEngineVector3.addScaled(middle, axis, axial);
  }

  // The reach onto the site, aimed at a target as wide as its grip, the hold,
  // and the return over the same transport.
  const reach: number = AutoMovieEngineVector3.distance(
    AutoMovieMotionHumanFrame.at(context, {
      target: { type: "link", link: `${side}Hand` },
      seconds: 0,
    }).position,
    site,
  );
  const phases: IAutoMovieMotionHumanPhases<Instant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "reach",
          length: {
            type: "aimed",
            reach,
            target: affordance.aperture ?? body.measure.handBreadth,
          },
          event: false,
        },
        { name: "strokeStart", length: hold, still: true },
        { name: "relax", length: { type: "transport", reach } },
      ],
      names: { strokeStart: "ready", relax: "strokeEnd" },
    });
  return AutoMovieMotionHumanAuthoring.act(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanGrip.on(context, {
        phases,
        target: { type: "site", entity: subject, site: point },
        side,
        start: "start",
        time: "strokeStart",
        release: "relax",
        back: "end",
        ...(along === undefined ? {} : { along }),
      }),
    ],
  });
}

/*
 * The hold's instants.
 */
type Instant = "start" | "reach" | "strokeStart" | "relax" | "end";
