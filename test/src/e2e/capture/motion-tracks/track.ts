import { archivePerformance } from "../archivePerformance";

const performance = archivePerformance();

/** The host must await the source before it records the requested schedule. */
export default Promise.resolve({
  declarations: [performance],
  performance: performance.id,
  rates: [{ numerator: 4, denominator: 1 }],
});
