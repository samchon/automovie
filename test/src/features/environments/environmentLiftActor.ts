import {
  AutoMovieEngineFilm,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieEnvironment,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieStageActor,
  IAutoMovieStageSetPiece,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanActions,
  AutoMovieMotionHumanSupport,
} from "@automovie/motions";

import type { AutoMovieArchetypeEnvironment } from "../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironment";
import { motionHumanBody } from "../internal/motionHumanBody";

/** A scripted transfer whose start will be read from the native schedule. */
type Crossing = Omit<
  AutoMovieArchetypeEnvironment.ILiftCrossing,
  "id" | "start"
>;

/**
 * Stage a call, boarding, turn on the cab, ride and alighting on real lift prop
 * frames.
 */
export function environmentLiftActor(input: {
  environment: IAutoMovieEnvironment;
  id: string;
  lift: AutoMovieArchetypeEnvironment.ILiftDefinition;
  schedule: readonly AutoMovieArchetypeEnvironment.ILiftKey[];
  node?: string;
}): { film: AutoMovieMotionHumanPerformance; actor: IAutoMovieStageActor } {
  const { environment, id, lift } = input;
  const item: string = id.slice(id.lastIndexOf("/") + 1);
  const ground: IAutoMovieTransform = environment.anchors[`${item}/ground`]!;
  const cab: string = `${id}/cab`;
  const lowerPad: string = `${id}/stops/ground/landing`;
  const upperPad: string = `${id}/stops/upper/landing`;
  const call: string = `${id}/stops/ground/call`;
  const props: IAutoMovieMotionHumanProp[] = [
    cab,
    lowerPad,
    upperPad,
    call,
  ].map((node: string): IAutoMovieMotionHumanProp => {
    const model = environment.runtime.props.find(
      (candidate): boolean => candidate.node === node,
    )!.model;
    const piece: IAutoMovieStageSetPiece = environment.stage.set!.find(
      (candidate): boolean => candidate.node === node,
    )!;
    function frame(time: number): IAutoMovieRigidTransform {
      const placed: IAutoMovieTransform | null =
        AutoMovieEngineFilm.bakedTransformFromClipsAt(
          environment.runtime.objectMotions,
          node,
          time,
        );
      return {
        position: placed?.translation ?? piece.position,
        rotation:
          placed?.rotation ??
          piece.rotation ??
          AutoMovieEngineQuaternion.identity(),
      };
    }
    const affordances: IAutoMovieAffordance[] = model.affordances ?? [];
    return {
      subject: node,
      frame: frame(0),
      fixed: true,
      motion: frame,
      affordances,
      points: Object.fromEntries(
        affordances.map((affordance: IAutoMovieAffordance) => [
          affordance.id,
          {
            point: affordance.frame.translation,
            normal: AutoMovieEngineQuaternion.rotateVector(
              affordance.frame.rotation,
              AutoMovieEngineVector3.create(0, 1, 0),
            ),
          },
        ]),
      ),
    };
  });
  function local(x: number, z: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      ground.translation,
      AutoMovieEngineQuaternion.rotateVector(
        ground.rotation,
        AutoMovieEngineVector3.create(x, 0, z),
      ),
    );
  }
  const ahead: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    ground.rotation,
    AutoMovieEngineVector3.create(0, 0, 1),
  );
  const yaw: number = (Math.atan2(ahead.x, ahead.z) * 180) / Math.PI;
  // At this mark the displayed quiet-stance toes clear the sill by 5.5 mm.
  const at: IAutoMovieVector3 = local(0.37, 0.342);
  const passageX: number = 0.32;
  const node: string = input.node ?? "lift-rider";
  const walkAcross: IAutoMovieMotionHumanActionLaw<Crossing> = {
    name: "liftDockTransfer",
    interrupts: AutoMovieMotionHumanActions.stand.interrupts,
    plan: (context) =>
      AutoMovieMotionHumanSupport.supportTransfer({
        ...context,
        params: lift.transfer({
          ...context.params,
          id,
          start: context.start,
        }),
      }),
  };
  // The rider waits in the cab until the lift's schedule has it docked at the
  // upper stop with its doors open.
  const opened: AutoMovieArchetypeEnvironment.ILiftKey | undefined =
    input.schedule.find(
      (key: AutoMovieArchetypeEnvironment.ILiftKey): boolean =>
        key.stop === "upper" && key.doors === "open",
    );
  if (opened === undefined)
    throw new Error(`The lift ${id} never opens at its upper stop.`);
  const exitFrom: number = opened.seconds;
  const wait: IAutoMovieMotionHumanActionLaw = {
    name: "liftCabWait",
    interrupts: AutoMovieMotionHumanActions.stand.interrupts,
    plan: (context) =>
      AutoMovieMotionHumanActions.stand.plan({
        ...context,
        params: {
          sway: 0,
          hold: exitFrom - context.start,
          on: { prop: cab },
        },
      }),
  };
  function depth(prop: IAutoMovieMotionHumanProp): number {
    const metres: number | undefined = prop.affordances?.find(
      (value: IAutoMovieAffordance): boolean => value.id === "sill",
    )?.depth;
    if (metres === undefined)
      throw new Error(
        `The lift fixture needs the sill depth for ${prop.subject}.`,
      );
    return metres;
  }
  const cabDepth: number = depth(props[0]!);
  const landingDepth: number = depth(props[2]!);
  // The stock rider's heel projects 137 mm toward the sill from the
  // flat sole center at the staged heading. Use a 150 mm inset
  // on both arrivals so the full sole has room within the short transfer.
  const soleInset: number = 0.15;
  const board: Crossing = {
    stop: "ground",
    direction: "board",
    seconds: 2,
    lead: "left",
    landing: { x: passageX, z: cabDepth / 2 - soleInset },
  };
  const exit: Crossing = {
    stop: "upper",
    direction: "exit",
    seconds: 2,
    lead: "right",
    landing: { x: passageX, z: soleInset - landingDepth / 2 },
  };
  const film: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "environment-lift",
      props,
      laws: [walkAcross, wait],
      performers: [
        {
          subject: node,
          body: motionHumanBody("m-average"),
          at,
          yaw: yaw + 180,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject(node)
        .stand({ hold: 1.1, sway: 0, on: { prop: lowerPad } })
        .over((onPad) =>
          onPad.touch({
            target: { kind: "prop", subject: call, point: "call" },
            kind: "press",
            hand: "right",
            effector: "palm",
            hold: 0.02,
          }),
        )
        .registered(walkAcross.name, board)
        .walk({
          // Turn with both soles still inside the cab and within reach of the landing.
          to: local(passageX, -0.26),
          face: yaw,
          pace: "normal",
          on: { prop: cab },
        })
        .registered(wait.name)
        .registered(walkAcross.name, exit)
        .stand({ hold: 0.9, sway: 0, on: { prop: upperPad } }).node,
    });
  return { film, actor: { node, position: at, facingDeg: yaw + 180 } };
}
