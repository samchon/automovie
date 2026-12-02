import { AutoMovieEngineSwingTwistRange } from "@automovie/engine";
import type {
  IAutoMovieJointAxes,
  IAutoMovieJointRotationFrame,
  IAutoMovieQuaternion,
  IAutoMovieSwingTwistRange,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../internal/nclose";
import { throwsError } from "../../internal/throwsError";

/**
 * Read physical swing and clinical twist on a fixed, admitted frame.
 *
 * On F=X, A=Y, T=Z, Rx(f) Rz(t) sends the rest direction Z to
 * (0,-sin(f),cos(f)). For |f|<180 its swing is |f| and its twist is t. The
 * declared clinical twist map has sign -1 and neutral 10 degrees, so the
 * expected clinical twist is 10-t. These axis-angle facts give the physical
 * readings independently of the reader. B's direction lies
 * along -Y in the XY plane, so its azimuth from X about Z is -90 degrees; rest
 * has no unique physical azimuth.
 *
 * Scenarios:
 *
 * 1. A prepared frame reads A=Rz(30), B=Rx(20)Rz(-15), restored A and -A. Physical
 *    direction/swing/twist follow those equations. Earlier reading records
 *    remain owned after caller mutation and later numerical reads.
 * 2. Rig twist -170 maps to the clinical half turn, represented at -180.
 *    The neighboring rig twists -169 and -171 land at 179 and -179.
 * 3. Preparing a frame with zero flexion axis refuses that axis, and the
 *    existing reader still answers on its original frame.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers signed quaternion equivalence, output ownership, chart wrapping and axis admission.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares a fixed basis, reads A/B/A, mutates a result and compares a sign-flipped rotation. Samples both sides of the half turn and checks the refusal of a separate malformed frame.
 * @evidence contracts/development/testing.md#independent-expectations The explicit cardinal quaternion composition sends rest Z to (0, -sin(f), cos(f)), with swing |f| and clinical twist 10 minus rig twist. Positive flexion points toward -Y at azimuth -90.
 */
export function test_engine_kinematics_swing_twist_range(): void {
  const findings: string[] = [];
  const axes: IAutoMovieJointAxes = {
    flexion: { x: 1, y: 0, z: 0 },
    abduction: { x: 0, y: 1, z: 0 },
    twist: { x: 0, y: 0, z: 1 },
  };
  const joint: IAutoMovieJointRotationFrame = {
    axes,
    frame: { twist: { sign: -1, neutral: 10 } },
  };

  /** Collect whole scenarios without converting their thrown errors to passes. */
  function scenario(label: string, task: () => void): void {
    try {
      task();
    } catch (error) {
      findings.push(`${label}: ${String(error)}`);
    }
  }

  /** Compose these two cardinal factors directly, without a production helper. */
  function rotation(flexion: number, twist: number): IAutoMovieQuaternion {
    const f: number = (flexion * Math.PI) / 360;
    const t: number = (twist * Math.PI) / 360;
    return {
      x: Math.sin(f) * Math.cos(t),
      y: -Math.sin(f) * Math.sin(t),
      z: Math.cos(f) * Math.sin(t),
      w: Math.cos(f) * Math.cos(t),
    };
  }

  /** Admit observed finite coordinates before comparing their physical values. */
  function physical(
    label: string,
    reading: IAutoMovieSwingTwistRange.IReading,
    flexion: number,
    twist: number,
    expectedTwist: number = 10 - twist,
  ): void {
    const radians: number = (flexion * Math.PI) / 180;
    if (
      !(
        nclose(reading.direction.x, 0) &&
        nclose(reading.direction.y, -Math.sin(radians)) &&
        nclose(reading.direction.z, Math.cos(radians)) &&
        nclose(
          Math.hypot(
            reading.direction.x,
            reading.direction.y,
            reading.direction.z,
          ),
          1,
        ) &&
        nclose(reading.swing, Math.abs(flexion)) &&
        nclose(reading.twist, expectedTwist) &&
        (flexion === 0 || nclose(reading.azimuth, flexion > 0 ? -90 : 90))
      )
    )
      findings.push(
        `${label}: physical direction, swing or clinical twist differs`,
      );
  }

  const read = AutoMovieEngineSwingTwistRange.prepareRead(joint);
  scenario("immutable prepared numerical readings", (): void => {
    const a: IAutoMovieSwingTwistRange.IReading = read(rotation(0, 30));
    const b: IAutoMovieSwingTwistRange.IReading = read(rotation(20, -15));
    const restored: IAutoMovieSwingTwistRange.IReading = read(rotation(0, 30));
    physical("A", a, 0, 30);
    physical("B", b, 20, -15);
    physical("restored A", restored, 0, 30);
    if (
      !(
        a !== b &&
        a !== restored &&
        a.direction !== b.direction &&
        a.direction !== restored.direction
      )
    )
      findings.push("prepared readings or directions share returned ownership");
    a.direction.y = 999;
    a.twist = 1234;
    const sign: IAutoMovieQuaternion = rotation(0, 30);
    physical(
      "opposite quaternion sign",
      read({ x: -sign.x, y: -sign.y, z: -sign.z, w: -sign.w }),
      0,
      30,
    );
    physical("earlier B remains owned", b, 20, -15);
    if (!(a.direction.y === 999 && a.twist === 1234))
      findings.push("a later read repaired caller-owned earlier output");
  });

  scenario("clinical twist wraps at the half turn", (): void => {
    physical("before the cut", read(rotation(0, -169)), 0, -169, 179);
    physical("at the cut", read(rotation(0, -170)), 0, -170, -180);
    physical("after the cut", read(rotation(0, -171)), 0, -171, -179);
  });

  scenario("preparation refuses an invalid axis", (): void => {
    const invalid: IAutoMovieJointRotationFrame = {
      ...joint,
      axes: { ...axes, flexion: { x: 0, y: 0, z: 0 } },
    };
    if (
      !throwsError(
        () => AutoMovieEngineSwingTwistRange.prepareRead(invalid),
        "swingTwistRange axes.flexion must have non-zero length",
      )
    )
      findings.push("preparation accepted a zero flexion axis");
    physical("original reader stays valid", read(rotation(0, 30)), 0, 30);
  });

  TestValidator.equals(
    "swing/twist preparation remains operation-owned",
    findings,
    [],
  );
}
