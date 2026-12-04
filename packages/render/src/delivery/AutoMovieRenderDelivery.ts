import type {
  IAutoMovieAssertProductionPngPictureProps,
  IAutoMovieAssertProductionVideoProfileProps,
  IAutoMovieAuditEncodedPresentationExpected,
  IAutoMovieAuditEncodedPresentationProbe,
  IAutoMovieDecodedFrameAudit,
  IAutoMovieDeliveryContentAudit,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieProductionAudioProbe,
  IAutoMovieProductionPngProfile,
  IAutoMovieProductionVideoProfile,
  IAutoMovieResolveProductionPngProfileProps,
  IAutoMovieResolveProductionVideoProfileProps,
} from "@automovie/interface";

import { assertProductionAacProfile } from "../internal/encoded-media/assertProductionAacProfile";
import { assertProductionPngPicture } from "../internal/encoded-media/assertProductionPngPicture";
import { assertProductionVideoProfile } from "../internal/encoded-media/assertProductionVideoProfile";
import { auditDecodedFrames } from "../internal/delivery-verification/auditDecodedFrames";
import { auditDeliveryContent } from "../internal/delivery-verification/auditDeliveryContent";
import { auditEncodedPresentation } from "../internal/delivery-verification/auditEncodedPresentation";
import { isBlockingInspectionFinding } from "../internal/delivery-verification/isBlockingInspectionFinding";
import { isUnresolvedRequiredCoverage } from "../internal/delivery-verification/isUnresolvedRequiredCoverage";
import { resolveProductionPngProfile } from "../internal/encoded-media/resolveProductionPngProfile";
import { resolveProductionVideoProfile } from "../internal/encoded-media/resolveProductionVideoProfile";

/** Render-owned delivery profile and content-audit operations. */
export class AutoMovieRenderDelivery {
  /**
   * Decide whether a scene inspection finding blocks delivery.
   *
   * Only a confirmed error blocks. Candidate errors and confirmed warnings stay
   * in the audit without blocking.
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
   * Admit a decoder's framemd5 listing against a commissioned half-open frame
   * clock: exactly one stream-zero time base, exactly `expectedFrames` video
   * rows, and frame `i` presenting precisely `[i / fps, (i + 1) / fps)` in that
   * time base, checked on the exact native tick grid. Adjacent identical images
   * are reported as holds, never rejected. Malformed rows, gaps, overlaps,
   * reordering, excess frames and a nonzero start are refused. This proves
   * presentation continuity of decoded bytes, not motion or quality.
   *
   * @param text Complete FFmpeg framemd5 output.
   * @param expectedFrames Commissioned frame count, a positive safe integer.
   * @param fps Commissioned frames per second, a positive safe integer.
   * @returns The admitted frames and holds.
   */
  public static auditDecodedFrames(
    text: string,
    expectedFrames: number,
    fps: number,
  ): IAutoMovieDecodedFrameAudit {
    return auditDecodedFrames(text, expectedFrames, fps);
  }

  /** Audit decoded delivery evidence against its commissioned content rules. */
  public static auditContent(
    props: IAutoMovieDeliveryContentAudit.IProps,
  ): IAutoMovieDeliveryContentAudit.IResult {
    return auditDeliveryContent(props);
  }

  /**
   * Audit an encoded file against its commissioned stream profile and exact
   * duration.
   */
  public static auditEncodedPresentation(
    probe: IAutoMovieAuditEncodedPresentationProbe,
    expected: IAutoMovieAuditEncodedPresentationExpected,
  ): void {
    auditEncodedPresentation(probe, expected);
  }

  private constructor() {}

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

  /** Resolve the PNG profile one output role must emit. */
  public static resolvePngProfile(
    props: IAutoMovieResolveProductionPngProfileProps,
  ): IAutoMovieProductionPngProfile {
    return resolveProductionPngProfile(props);
  }
}
