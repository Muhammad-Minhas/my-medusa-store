import { Module } from "@medusajs/framework/utils";
import { Report } from "./models/report";
import { ReportService } from "./services/report.service";
import { ReportGeneratorRegistry } from "./utils/report-generator-registry";
import { SalesReportGenerator } from "./generators/sales-report.generator";
import { CancelledOrdersReportGenerator } from "./generators/cancelled-orders-report.generator";
import { ReportType } from "./types";

/**
 * Reports Module
 *
 * This module implements a Domain-Driven Design (DDD) approach to reporting,
 * following Medusa v2 conventions and Rails-like service/workflow patterns.
 *
 * Architecture:
 * - Single Report entity with report_type enum (no polymorphism, STI, or separate tables)
 * - Strategy Pattern for report generators (extensible, open/closed principle)
 * - Registry pattern for dynamic generator resolution
 * - Workflow orchestration for multi-step report generation
 * - Thin HTTP handlers (routes/controllers)
 * - Dependency Injection via Medusa container
 *
 * To add a new report type (e.g., inventory_report):
 *
 * 1. Create a new generator: src/modules/reports/generators/inventory-report.generator.ts
 *    - Implement ReportGenerator interface
 *    - Implement generate(filters) method
 *
 * 2. Register in this module loader:
 *    - Import the generator
 *    - Add to registry.register() in the module definition
 *
 * 3. No other changes needed!
 *    - No DB migration (uses existing reports table)
 *    - No Report model changes
 *    - No workflow changes
 *    - No controller changes
 *
 * Example:
 *
 *   import { InventoryReportGenerator } from "./generators/inventory-report.generator";
 *
 *   // In the exports below, add:
 *   registry.register(ReportType.INVENTORY_REPORT, new InventoryReportGenerator(container));
 */
export const reportModule: Module = {
  key: "reports",
  loaders: [
    async (container) => {
      /**
       * Register database entities
       */
      const orm = container.resolve("orm");
      orm.defineCustomRepository("reportRepository", Report);

      /**
       * Register ReportService (CRUD, status management)
       */
      container.register("reportService", (container) => {
        return new ReportService(container);
      });

      /**
       * Register ReportGeneratorRegistry (Strategy pattern registry)
       */
      container.register("reportGeneratorRegistry", (container) => {
        const registry = new ReportGeneratorRegistry();

        // Register built-in generators
        registry.register(
          ReportType.SALES_REPORT,
          new SalesReportGenerator(container)
        );
        registry.register(
          ReportType.CANCELLED_ORDERS_REPORT,
          new CancelledOrdersReportGenerator(container)
        );

        // Future generators can be registered here:
        // registry.register(ReportType.INVENTORY_REPORT, new InventoryReportGenerator(container));
        // registry.register(ReportType.REFUNDS_REPORT, new RefundsReportGenerator(container));
        // ... etc

        return registry;
      });

      // Optional: Register other utilities
      // container.register("csvWriter", () => new CsvWriter("storage/reports"));
    },
  ],
};

/**
 * Exports for module discovery and re-export
 */
export * from "./types";
export * from "./models/report";
export * from "./services/report.service";
export * from "./generators/report-generator.interface";
export * from "./utils/report-generator-registry";
export * from "./utils/csv-writer";
export { generateReportWorkflow } from "./workflows/generate-report.workflow";
