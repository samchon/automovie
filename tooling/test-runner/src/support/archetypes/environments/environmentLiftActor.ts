import {
  AutoMovieEngineBeat,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieEnvironment,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieStageActor,
  IAutoMovieStageSetPiece,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCarrier,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGait,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
} from "@automovie/motions";

import type { AutoMovieArchetypeEnvironment } from "../../../../../../packages/archetypes/src/environments/AutoMovieArchetypeEnvironment";
import { motionHumanBody } from "../../human/motionHumanBody";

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
    const placedAt = AutoMovieEngineBeat.prepareBakedTransformFromClipsAt(
      environment.runtime.objectMotions,
      node,
    );
    function frame(time: number): IAutoMovieRigidTransform {
      const placed: IAutoMovieTransform | null = placedAt(time);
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
  function pressCall(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanPrepared {
    // Meet the button after the stand settles and withdraw before boarding.
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "approach", length: 0.53, fixed: true, event: false },
        { name: "ready", length: 0.02, still: true },
        { name: "relax", length: 0.53, fixed: true },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      overlay: true,
      decisive: "ready",
      parts: [
        AutoMovieMotionHumanReach.arm(context, {
          phases,
          // Facing into the cab puts the right shoulder on the button's side.
          side: "right",
          shape: "point",
          recourse: [],
          stages: [
            {
              type: "goal",
              goal: {
                effector: { type: "hand", side: "right", surface: "indexTip" },
                target: { type: "site", entity: call, site: "call" },
                // Approach obliquely from inside the opening. The index still
                // points into the plate, with the wrist beside the chest.
                offset: {
                  position: AutoMovieEngineVector3.create(0, 0, 0),
                  rotation: AutoMovieEngineQuaternion.prepareAxisAngle({
                    x: 0,
                    y: 0,
                    z: 1,
                  })(45),
                },
              },
              start: "ready",
              end: "relax",
              touch: true,
            },
          ],
          back: "end",
        }),
      ],
    });
  }
  function walkAcross(
    context: IAutoMovieMotionHumanActionContext<Crossing>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanCarrier.supportTransfer({
      ...context,
      params: lift.transfer({
        ...context.params,
        id,
        start: context.offset,
      }),
    });
  }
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
  function wait(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanEveryday.stand({
      ...context,
      params: {
        sway: 0,
        hold: exitFrom - context.offset,
        on: { prop: cab },
      },
    });
  }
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
    duration: 2,
    lead: "left",
    landing: { x: passageX, z: cabDepth / 2 - soleInset },
  };
  const exit: Crossing = {
    stop: "upper",
    direction: "exit",
    duration: 2,
    lead: "right",
    landing: { x: passageX, z: soleInset - landingDepth / 2 },
  };
  const film: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "environment-lift",
      props,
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
        .play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 1.1, sway: 0, on: { prop: lowerPad } },
        })
        .over((onPad) =>
          onPad.play({ name: "touch", template: pressCall, params: {} }),
        )
        .play({ name: "liftDockTransfer", template: walkAcross, params: board })
        .play({
          name: "walk",
          template: AutoMovieMotionHumanGait.walk,
          params: {
            // Turn with both soles still inside the cab and within reach of the landing.
            to: local(passageX, -0.26),
            face: yaw,
            pace: "normal",
            on: { prop: cab },
          },
        })
        .play({ name: "liftCabWait", template: wait, params: {} })
        .play({ name: "liftDockTransfer", template: walkAcross, params: exit })
        .play({
          name: "stand",
          template: AutoMovieMotionHumanEveryday.stand,
          params: { hold: 0.9, sway: 0, on: { prop: upperPad } },
        }).node,
    });
  return { film, actor: { node, position: at, facingDeg: yaw + 180 } };
}

/** A scripted transfer whose start will be read from the native schedule. */
type Crossing = Omit<
  AutoMovieArchetypeEnvironment.ILiftCrossing,
  "id" | "start"
>;
