import type {
  IAutoMovieAssertProductionPngPictureProps,
  IAutoMovieAssertProductionVideoProfileProps,
  IAutoMovieAuditEncodedPresentationExpected,
  IAutoMovieAuditEncodedPresentationProbe,
  IAutoMovieDecodedFrameAudit,
  IAutoMovieDeliveryContentAudit,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieProductionAudioProbe,
  IAutoMovieProductionFrameRate,
  IAutoMovieProductionPngPicture,
  IAutoMovieProductionPngProfile,
  IAutoMovieProductionProfileFinding,
  IAutoMovieProductionVideoProfile,
  IAutoMovieRenderSpec,
  IAutoMovieResolveProductionPngProfileProps,
  IAutoMovieResolveProductionVideoProfileProps,
  IAutoMovieVideoEncodingPlan,
} from "@automovie/interface";

import { auditDecodedFrames } from "../internal/delivery-verification/auditDecodedFrames";
import { auditDeliveryContent } from "../internal/delivery-verification/auditDeliveryContent";
import { auditEncodedPresentation } from "../internal/delivery-verification/auditEncodedPresentation";
import { compareEncodedPresentation } from "../internal/delivery-verification/compareEncodedPresentation";
import { isBlockingInspectionFinding } from "../internal/delivery-verification/isBlockingInspectionFinding";
import { isUnresolvedRequiredCoverage } from "../internal/delivery-verification/isUnresolvedRequiredCoverage";
import { assertProductionAacProfile } from "../internal/encoded-media/assertProductionAacProfile";
import { assertProductionPngPicture } from "../internal/encoded-media/assertProductionPngPicture";
import { assertProductionVideoProfile } from "../internal/encoded-media/assertProductionVideoProfile";
import { compareProductionAacProfile } from "../internal/encoded-media/compareProductionAacProfile";
import { compareProductionVideoProfile } from "../internal/encoded-media/compareProductionVideoProfile";
import { orderDelivery } from "../internal/encoded-media/orderDelivery";
import { readPngPicture } from "../internal/encoded-media/readPngPicture";
import { resolveProductionPngProfile } from "../internal/encoded-media/resolveProductionPngProfile";
import { resolveProductionVideoProfile } from "../internal/encoded-media/resolveProductionVideoProfile";

/** Render-owned delivery profile and content-audit operations. */
export class AutoMovieRenderDelivery {
  /**
   * Decide whether a scene inspection finding blocks delivery.
   *
   * A confirmed finding blocks if its checker says so with `blocks`, or if it is
   * an error and its checker says nothing. Every other finding stays in the audit
   * without blocking.
   */
  public static isBlockingInspectionFinding(
    finding: IAutoMovieInspectionDiagnostics.IFinding,
  ): boolean {
    return isBlockingInspectionFinding(finding);
  }

  /**
   * Decide whether one inspection coverage row leaves required coverage
   * unresolved for delivery.
   *
   * A required row that was deferred or unsupported is unresolved. Optional
   * rows and authored exclusions do not block. Missing output frames are a
   * separate audit condition this row cannot show.
   */
  public static isUnresolvedRequiredCoverage(
    coverage: IAutoMovieInspectionDiagnostics.ICoverage,
  ): boolean {
    return isUnresolvedRequiredCoverage(coverage);
  }

  /**
   * Verify an FFmpeg framemd5 listing against the exact presentation grid.
   *
   * Require one stream-zero time base and the commissioned frame count.
   * Each frame must cover `[i / rate, (i + 1) / rate)` to the nearest native
   * tick, and exactly where the time base holds the rate exactly.
   * Report adjacent equal hashes as holds.
   *
   * @param text Complete FFmpeg framemd5 output.
   * @param expectedFrames Commissioned frame count, a positive safe integer.
   * @param frameRate Commissioned frames per second, as a number or its exact
   *   ratio.
   * @returns The admitted frames and holds.
   */
  public static auditDecodedFrames(
    text: string,
    expectedFrames: number,
    frameRate: number | IAutoMovieProductionFrameRate,
  ): IAutoMovieDecodedFrameAudit {
    return auditDecodedFrames(text, expectedFrames, frameRate);
  }

  /** Audit decoded delivery evidence against its commissioned content rules. */
  public static auditContent(
    props: IAutoMovieDeliveryContentAudit.IProps,
  ): IAutoMovieDeliveryContentAudit.IResult {
    return auditDeliveryContent(props);
  }

  /**
   * List every difference between an encoded file and its order: the streams
   * and the exact duration it was commissioned with.
   */
  public static compareEncodedPresentation(
    probe: IAutoMovieAuditEncodedPresentationProbe,
    expected: IAutoMovieAuditEncodedPresentationExpected,
  ): IAutoMovieAuditEncodedPresentationExpected.IDifference[] {
    return compareEncodedPresentation(probe, expected);
  }

  /**
   * State what the encoded file of a plan must hold, for
   * {@link compareEncodedPresentation}, from the render's delivery format.
   *
   * @param sounds The number of sound tracks the plan muxed.
   */
  public static orderPresentation(
    spec: IAutoMovieRenderSpec,
    plan: Pick<IAutoMovieVideoEncodingPlan, "frameCount" | "frameRate">,
    sounds: number,
  ): IAutoMovieAuditEncodedPresentationExpected {
    return orderDelivery(spec, plan, sounds);
  }

  /** Refuse an encoded file that differs from its order. */
  public static auditEncodedPresentation(
    probe: IAutoMovieAuditEncodedPresentationProbe,
    expected: IAutoMovieAuditEncodedPresentationExpected,
  ): void {
    auditEncodedPresentation(probe, expected);
  }

  private constructor() {}

  /** List how a probed audio track differs from the production AAC profile. */
  public static compareAacProfile(
    actual: IAutoMovieProductionAudioProbe,
  ): IAutoMovieProductionProfileFinding[] {
    return compareProductionAacProfile(actual);
  }

  /** List how a probed video track differs from its expected delivery profile. */
  public static compareVideoProfile(
    props: IAutoMovieAssertProductionVideoProfileProps,
  ): IAutoMovieProductionProfileFinding[] {
    return compareProductionVideoProfile(props);
  }

  /** Refuse a probed audio track that differs from the production AAC profile. */
  public static assertAacProfile(actual: IAutoMovieProductionAudioProbe): void {
    assertProductionAacProfile(actual);
  }

  /**
   * Refuse a probed video track that differs from its expected delivery
   * profile.
   */
  public static assertVideoProfile(
    props: IAutoMovieAssertProductionVideoProfileProps,
  ): void {
    assertProductionVideoProfile(props);
  }

  /** Resolve the fixed H.264-in-MP4 profile for an authored raster and rate. */
  public static resolveVideoProfile(
    props: IAutoMovieResolveProductionVideoProfileProps,
  ): IAutoMovieProductionVideoProfile {
    return resolveProductionVideoProfile(props);
  }

  /** Refuse a decoded PNG picture that differs from its output role profile. */
  public static assertPngPicture(
    props: IAutoMovieAssertProductionPngPictureProps,
  ): void {
    assertProductionPngPicture(props);
  }

  /**
   * Decode a PNG file and read the facts {@link assertPngPicture} compares. A
   * file that is cut, damaged or no PNG is refused with the reason.
   */
  public static readPngPicture(
    bytes: Uint8Array,
  ): Promise<IAutoMovieProductionPngPicture> {
    return readPngPicture(bytes);
  }

  /** Resolve the PNG profile the writer of one picture must emit. */
  public static resolvePngProfile(
    props: IAutoMovieResolveProductionPngProfileProps,
  ): IAutoMovieProductionPngProfile {
    return resolveProductionPngProfile(props);
  }
}
