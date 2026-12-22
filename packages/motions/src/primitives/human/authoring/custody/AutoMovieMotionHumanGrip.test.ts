import { AutoMovieGeometryFilmToleranceOperations, AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanGrip } from "./AutoMovieMotionHumanGrip";
import type { IMotionFeaturePromise } from "../../../../executable/cases/feature/IMotionFeaturePromise";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";
import { playHumanOperand } from "../../../../internal/test/motions/playHumanOperand";

const BODIES = ["m-average", "f-small"] as const;
const SIDES: readonly AutoMovieHumanSide[] = ["right", "left"];
const SITE: number = AutoMovieGeometryFilmToleranceOperations.FILM_SITE;

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.test.ts",
  line: 22,
  column: 3,
};

const GRASP: readonly playHumanOperand.IPhase[] = [
  { name: "reach", length: 0.6 },
  { name: "hold", length: 1, event: true },
  { name: "open", length: 0.6, event: true },
];

const TURN: readonly IAutoMovieMotionHumanPhases.IPhase<string>[] = [
  { name: "seat", length: 0.6, fixed: true, event: false },
  { name: "turn", length: 1, fixed: true },
  { name: "withdraw", length: 0.6, fixed: true },
];

function admit(
  operation: IAutoMovieMotionHumanOperand<string>,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<string>[] = GRASP.map(({ name, length }) => ({
    name,
    length: length as number,
    fixed: true,
    event: false,
  })),
): void {
  const [action] = humanPerformer(location, "a", [
    {
      name: operation.type,
      law: {
        type: "human",
        timing: { type: "input" },
        base: { type: "entered", props: {} },
        parts: [{ type: "input", operation: operation.type, name: "grip" }],
        policy: {},
      },
      binding: { timing: { phases }, operands: { grip: operation } },
    },
  ]).actions;
  assert.ok(action?.program.type === "program");
  const result = motionSession().motion.author.program(action.program);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
}

describe("AutoMovieMotionHumanGrip", () => {
  test("on declares a handle grip and admits through the compiler", (): void => {
    for (const side of SIDES) {
      const op = AutoMovieMotionHumanGrip.on<string>({
        target: { type: "site", entity: "carrier", site: side },
        side,
        time: "hold",
        release: "open",
        back: "end",
      });
      assert.equal(op.type, "gripOn");
      assert.equal(op.props.side, side);
      admit(op);
    }
  });

  test("handBack lays the back of either open hand on the named own region from its arrival to its leaving, for any body", (): void => {
    for (const turn of [0, 30, -45]) {
      const op = AutoMovieMotionHumanGrip.handBack<string>({
        side: "right",
        site: "lowerBack",
        contact: "hold",
        release: "open",
        back: "end",
        turn,
      });
      assert.equal(op.type, "handBack");
      assert.equal(op.props.turn, turn);
      admit(op);
    }
    const cases = BODIES.flatMap((name) =>
      ([["right", "lowerBack"], ["left", "hipLeft"]] as const).map(([side, site]): playHumanOperand.IProps => ({
        name: `grip-hand-back-${name}-${side}-${site}`,
        location,
        performers: [{ subject: "a", body: name }],
        phases: GRASP,
        declare: () => [
          AutoMovieMotionHumanGrip.handBack<string>({ side, site, contact: "hold", release: "open", back: "end", turn: 0 }),
        ],
        promises: [
          {
            type: "meet",
            a: { type: "region", region: site },
            b: { type: "region", region: side === "left" ? "handBackLeft" : "handBackRight" },
            during: { type: "between", from: "hold", to: "open" },
            flat: true,
          },
        ],
      })),
    );
    assert.deepEqual(
      Object.fromEntries(cases.map((props) => [props.name, playHumanOperand(props)])),
      Object.fromEntries(cases.map(({ name }) => [name, []])),
    );
  });

  test("drive moves the gripping hand or the fingertip with the mechanism by the stated travel between drive and driven, for any body", (): void => {
    const cases = BODIES.flatMap((name) => SIDES.flatMap((side): playHumanOperand.IProps[] => {
      const lateral = side === "left" ? 1 : -1;
      const slider: IAutoMovieRigidTransform = {
        position: { x: lateral * 0.2, y: 1.18, z: 0.35 },
        rotation: AutoMovieGeometryQuaternion.identity(),
      };
      const button: IAutoMovieRigidTransform = {
        position: { ...slider.position, y: slider.position.y + 0.1 },
        rotation: AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
      };
      const socket = side === "left" ? "gripLeft" : "gripRight";
      const tip: AutoMovieHumanoidRegion = side === "left" ? "indexTipLeft" : "indexTipRight";
      return ([
        ["slide-short", slider, "grip", { type: "slide", travel: 0.1 }, 0.1, { type: "socket", socket }],
        ["slide-long", slider, "grip", { type: "slide", travel: 0.2 }, 0.2, { type: "socket", socket }],
        ["press", button, "indexTip", { type: "press", travel: 0.02 }, 0.02, { type: "region", region: tip }],
      ] as const).map(([label, target, surface, mechanism, travel, point]) => ({
        name: `grip-drive-${name}-${side}-${label}`,
        location,
        performers: [{ subject: "a", body: name }],
        phases: GRASP,
        declare: () => [
          AutoMovieMotionHumanGrip.drive<string>({
            target: { type: "world", transform: target },
            effector: { type: "hand", side, surface },
            mechanism,
            time: "hold",
            holdEnd: "open",
            end: "end",
          }),
        ],
        promises: [
          { type: "meet", a: point, b: { type: "world", point: target.position }, during: { type: "at", instants: ["drive"] } },
          {
            type: "travel",
            point,
            from: "drive",
            to: "driven",
            minimum: travel - SITE,
            maximum: travel + SITE,
          },
        ] satisfies IMotionFeaturePromise[],
      }));
    }));
    assert.deepEqual(
      Object.fromEntries(cases.map((props) => [props.name, playHumanOperand(props)])),
      Object.fromEntries(cases.map(({ name }) => [name, []])),
    );
  });

  test("driveTool declares tool-to-fastener mating, turn angle and clearance on the compiler program", (): void => {
    for (const angle of [-90, 90]) {
      const op = AutoMovieMotionHumanGrip.driveTool<string>({
        target: { type: "site", entity: "fastener", site: "drive" },
        tool: { prop: "wrench", site: "drive" },
        side: "right",
        time: "turn",
        holdEnd: "withdraw",
        end: "end",
        angle,
        clearance: 0.045,
      });
      assert.equal(op.type, "gripDriveTool");
      assert.equal(op.props.angle, angle);
      assert.equal(op.props.clearance, 0.045);
      admit(op, TURN);
    }
  });
});
