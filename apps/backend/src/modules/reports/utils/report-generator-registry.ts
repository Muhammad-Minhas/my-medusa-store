import { ReportType } from "../types";
import { ReportGenerator } from "../generators/report-generator.interface";

/**
 * ReportGeneratorRegistry
 * Maps report_type enum values to their respective generator instances.
 * Implements the Registry Pattern for extensibility.
 *
 * Usage:
 *   const generator = registry.get(ReportType.SALES_REPORT);
 *   const result = await generator.generate(filters);
 *
 * To add a new report type:
 *   1. Create a new generator class
 *   2. Register it here: registry.set(ReportType.NEW_REPORT, new NewReportGenerator())
 *   No workflow, controller, or model changes needed!
 */
export class ReportGeneratorRegistry {
  private generators: Map<ReportType, ReportGenerator> = new Map();

  /**
   * Register a generator for a report type
   */
  register(reportType: ReportType, generator: ReportGenerator): void {
    this.generators.set(reportType, generator);
  }

  /**
   * Get a generator by report type
   * Throws if no generator is registered for the type
   */
  get(reportType: ReportType): ReportGenerator {
    const generator = this.generators.get(reportType);
    if (!generator) {
      throw new Error(
        `No generator registered for report type: ${reportType}. ` +
          `Ensure the generator is registered in the ReportGeneratorRegistry.`
      );
    }
    return generator;
  }

  /**
   * Check if a generator is registered
   */
  has(reportType: ReportType): boolean {
    return this.generators.has(reportType);
  }

  /**
   * Get all registered report types
   */
  getRegisteredTypes(): ReportType[] {
    return Array.from(this.generators.keys());
  }
}
