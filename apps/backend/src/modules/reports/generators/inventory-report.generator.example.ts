/**
 * IMPLEMENTATION EXAMPLE: Adding Inventory Report
 *
 * This file demonstrates how trivial it is to add a new report type.
 * No database, workflow, service, or route changes required.
 * Only: 1) Create a generator class, 2) Register it.
 */

import { ReportGenerator } from "./report-generator.interface";
import { GeneratedFileMeta, ReportFilters } from "../types";
import { CsvWriter } from "../utils/csv-writer";
import { MedusaContainer } from "@medusajs/framework";

/**
 * InventoryReportGenerator
 * Generates a CSV of all products with current inventory levels.
 *
 * To activate this in production:
 * 1. Add ReportType.INVENTORY_REPORT to types/index.ts enum if not already there
 * 2. Uncomment the registration in src/modules/reports/index.ts
 */
export class InventoryReportGenerator implements ReportGenerator {
  private container: MedusaContainer;

  constructor(container: MedusaContainer) {
    this.container = container;
  }

  async generate(filters: ReportFilters): Promise<GeneratedFileMeta> {
    const logger = this.container.resolve("logger");
    const query = this.container.resolve("query");

    logger.info("[InventoryReportGenerator] Starting inventory report");

    // Query all products with variants and inventory
    const products = await query.graph({
      entity: "product",
      fields: [
        "id",
        "title",
        "sku",
        "status",
        "variants.id",
        "variants.title",
        "variants.sku",
        "variants.inventory_quantity",
        "collection.title",
      ],
      filters: {
        status: "published",
      },
    });

    logger.info(`[InventoryReportGenerator] Found ${products?.data?.length || 0} products`);

    // Define CSV headers
    const headers = [
      "Product ID",
      "Product Title",
      "Collection",
      "Variant Title",
      "SKU",
      "Inventory",
    ];

    // Build rows
    const rows = [];
    (products?.data || []).forEach((product: any) => {
      if (!product.variants || product.variants.length === 0) {
        rows.push([
          product.id,
          product.title,
          product.collection?.title || "N/A",
          "N/A",
          product.sku || "N/A",
          "0",
        ]);
      } else {
        product.variants.forEach((variant: any) => {
          rows.push([
            product.id,
            product.title,
            product.collection?.title || "N/A",
            variant.title || "Default",
            variant.sku || "N/A",
            variant.inventory_quantity || 0,
          ]);
        });
      }
    });

    logger.info(`[InventoryReportGenerator] Generated ${rows.length} rows`);

    // Generate CSV file
    const csvWriter = new CsvWriter();
    const fileName = this.generateFileName("inventory");
    const fileMeta = await csvWriter.writeToCsv(fileName, headers, rows);

    logger.info(
      `[InventoryReportGenerator] Completed. File: ${fileMeta.fileName}, Rows: ${rows.length}`
    );

    return {
      ...fileMeta,
      rowCount: rows.length,
    };
  }

  private generateFileName(reportType: string): string {
    const date = new Date().toISOString().split("T")[0];
    return `${reportType}-report-${date}.csv`;
  }
}

/**
 * INTEGRATION STEPS:
 *
 * 1. Make sure ReportType.INVENTORY_REPORT exists in types/index.ts
 *    (It's already defined there)
 *
 * 2. In src/modules/reports/index.ts, uncomment this line in the registry section:
 *
 *    import { InventoryReportGenerator } from "./generators/inventory-report.generator";
 *
 *    // Inside the container.register("reportGeneratorRegistry", ...) loader:
 *    registry.register(
 *      ReportType.INVENTORY_REPORT,
 *      new InventoryReportGenerator(container)
 *    );
 *
 * 3. Restart the backend
 *
 * 4. Call the API:
 *    POST /admin/reports/inventory
 *    (Note: You may need to create the route if it doesn't exist)
 *
 * That's it! No other code changes needed.
 */
