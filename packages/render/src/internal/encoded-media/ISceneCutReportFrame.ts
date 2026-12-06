/**
 * One marked frame of a scene-cut report: its header line and its `key=value`
 * lines.
 */
export interface ISceneCutReportFrame {
  /**
   * The `frame:<n> pts:<t> pts_time:<seconds>` line.
   */
  header: string;

  /**
   * Every value under the header, by key.
   */
  values: Map<string, string>;
}
