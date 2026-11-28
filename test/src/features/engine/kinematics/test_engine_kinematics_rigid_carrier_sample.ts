import { AutoMovieEngineRigidCarrierSample } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPlayback,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

/**
 * Carrier metadata only follows the actual model and its original pair of
 * source readers. The adapted prop keeps it only while both wrappers match.
 *
 * Scenarios:
 *
 * 1. The matching pair transfers copied interval bounds and a paired playback.
 *    Checking ownership does not evaluate any callback.
 * 2. An equivalent but differently owned model or socket reader is refused.
 * 3. Replacing either adapted wrapper removes access to both domains and playback
 *    while leaving an independent adapter's metadata in place.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers transfer of the original playback domain, ownership identity and revocation on either wrapper replacement.
 * @evidence contracts/development/testing.md#behavioral-verification Binds and adapts typed prop, model and socket readers, observes domain and playback metadata, and tracks whether callbacks were read.
 * @evidence contracts/development/testing.md#independent-expectations Only the exact original owner and both source readers identify the domain. A different reader or either replacement lacks that proof, while an independent unchanged adapter retains it.
 */
export function test_engine_kinematics_rigid_carrier_sample(): void {
  const frame: IAutoMovieRigidTransform = {
    position: { x: 0, y: 1, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const transform: IAutoMovieTransform = {
    translation: frame.position,
    rotation: frame.rotation,
    scale: { x: 1, y: 1, z: 1 },
  };
  const model: { id: string } = { id: "lift" };
  let calls: number = 0;
  function motion(): IAutoMovieRigidTransform {
    ++calls;
    return frame;
  }
  function point(): IAutoMovieTransform {
    ++calls;
    return transform;
  }
  const interval: {
    from: number;
    to: number;
    contains: AutoMovieEngineRigidCarrierSample.IHold["contains"];
  } = {
    from: 0.5,
    to: 1.25,
    contains: (seconds: number): boolean => seconds >= 0.5 && seconds < 1.25,
  };
  const playback: IAutoMovieMotionPlayback<AutoMovieEngineRigidCarrierSample.IRead> =
    {
      sample: (): AutoMovieEngineRigidCarrierSample.IRead => {
        ++calls;
        return { frame, point: (): IAutoMovieTransform => transform };
      },
    };
  const source: AutoMovieEngineRigidCarrierSample.IBinding =
    AutoMovieEngineRigidCarrierSample.bind(
      model,
      motion,
      point,
      [interval],
      playback,
    );
  function prop(): IAutoMovieMotionHumanProp &
    AutoMovieEngineRigidCarrierSample.IAdaptable {
    return {
      subject: "lift",
      frame,
      points: {},
      motion: (): IAutoMovieRigidTransform => frame,
      point: (): IAutoMovieMotionHumanProp.IPlacedPoint => ({
        point: frame.position,
        normal: { x: 0, y: 1, z: 0 },
      }),
    };
  }
  const accepted = prop();
  AutoMovieEngineRigidCarrierSample.adapt(
    accepted,
    model,
    source.motion,
    source.point,
  );
  interval.to = 99;
  const hold: AutoMovieEngineRigidCarrierSample.IHold | undefined =
    AutoMovieEngineRigidCarrierSample.holds(accepted)?.[0];
  TestValidator.predicate(
    "the clock and interval are borrowed without reading motion",
    hold !== undefined &&
      hold !== interval &&
      hold.from === 0.5 &&
      hold.to === 1.25 &&
      hold.contains(0.5) &&
      !hold.contains(1.25) &&
      AutoMovieEngineRigidCarrierSample.playback(accepted) === playback &&
      calls === 0,
  );

  const wrongModel = prop();
  const wrongSocket = prop();
  AutoMovieEngineRigidCarrierSample.adapt(
    wrongModel,
    { ...model },
    source.motion,
    source.point,
  );
  AutoMovieEngineRigidCarrierSample.adapt(
    wrongSocket,
    model,
    source.motion,
    (): IAutoMovieTransform => transform,
  );
  TestValidator.predicate(
    "a different identity or source reader carries no domains",
    AutoMovieEngineRigidCarrierSample.holds(wrongModel) === undefined &&
      AutoMovieEngineRigidCarrierSample.playback(wrongSocket) === undefined &&
      calls === 0,
  );

  const changedPoint = prop();
  const independent = prop();
  AutoMovieEngineRigidCarrierSample.adapt(
    changedPoint,
    model,
    source.motion,
    source.point,
  );
  AutoMovieEngineRigidCarrierSample.adapt(
    independent,
    model,
    source.motion,
    source.point,
  );
  accepted.motion = (): IAutoMovieRigidTransform => frame;
  changedPoint.point = (): undefined => undefined;
  TestValidator.predicate(
    "either wrapper replacement revokes its own adapter's metadata",
    AutoMovieEngineRigidCarrierSample.holds(accepted) === undefined &&
      AutoMovieEngineRigidCarrierSample.playback(accepted) === undefined &&
      AutoMovieEngineRigidCarrierSample.holds(changedPoint) === undefined &&
      AutoMovieEngineRigidCarrierSample.playback(changedPoint) === undefined &&
      AutoMovieEngineRigidCarrierSample.holds(independent)?.[0] === hold &&
      calls === 0,
  );
}
