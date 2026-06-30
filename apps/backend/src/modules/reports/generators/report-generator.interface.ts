import { GeneratedFileMeta, ReportFilters } from "../types";

/**
 * Strategy Pattern: ReportGenerator Interface
 * All report generators must implement this contract.
 * Decouples report generation logic from the orchestration (workflow).
 */
export interface ReportGenerator {
  /**
   * Generate a report and save it to storage.
   * Returns metadata about the generated file.
   */
  generate(filters: ReportFilters): Promise<GeneratedFileMeta>;
}
