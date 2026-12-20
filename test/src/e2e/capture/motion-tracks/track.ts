import { archivePerformance } from "../archivePerformance";

const performance = archivePerformance();

/** The host must await the source before it records the requested schedule. */
const track = Promise.resolve({
  declarations: [performance],
  performance: performance.id,
  rates: [{ numerator: 4, denominator: 1 }],
});

export default track;
