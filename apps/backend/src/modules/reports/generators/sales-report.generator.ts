import { ReportGenerator } from "./report-generator.interface";
import { GeneratedFileMeta, ReportFilters } from "../types";
import { CsvWriter } from "../utils/csv-writer";
import { MedusaContainer } from "@medusajs/framework";

/**
 * SalesReportGenerator
 * Generates a CSV report of completed orders with sales totals.
 *
 * Business logic:
 * - Query completed orders within date range
 * - Calculate order totals, tax, discounts
 * - Stream CSV to storage
 */
export class SalesReportGenerator implements ReportGenerator {
  private container: MedusaContainer;

  constructor(container: MedusaContainer) {
    this.container = container;
  }

  async generate(filters: ReportFilters): Promise<GeneratedFileMeta> {
    const logger = this.container.resolve("logger");
    const query = this.container.resolve("query");

    logger.info(`[SalesReportGenerator] Starting sales report generation`);

    // Query completed orders
    const orders = await query.graph({
      entity: "order",
      fields: [
        "id",
        "display_id",
        "status",
        "total",
        "subtotal",
        "tax_total",
        "discount_total",
        "created_at",
        "customer.email",
      ],
      filters: {
        status: "completed",
        ...(filters.start_date && {
          created_at: { $gte: new Date(filters.start_date) },
        }),
        ...(filters.end_date && {
          created_at: { $lte: new Date(filters.end_date) },
        }),
      },
    });

    logger.info(`[SalesReportGenerator] Found ${orders?.data?.length || 0} orders`);

    // Define CSV headers
    const headers = [
      "Order ID",
      "Customer Email",
      "Subtotal",
      "Tax",
      "Discount",
      "Total",
      "Date",
    ];

    // Prepare CSV rows
    const rows = (orders?.data || []).map((order: any) => [
      order.display_id || order.id,
      order.customer?.email || "N/A",
      (order.subtotal / 100).toFixed(2),
      (order.tax_total / 100).toFixed(2),
      (order.discount_total / 100).toFixed(2),
      (order.total / 100).toFixed(2),
      new Date(order.created_at).toISOString().split("T")[0],
    ]);

    // Generate CSV file
    const csvWriter = new CsvWriter();
    const fileName = this.generateFileName("sales");
    const fileMeta = await csvWriter.writeToCsv(fileName, headers, rows);

    logger.info(
      `[SalesReportGenerator] Completed. File: ${fileMeta.fileName}, Rows: ${rows.length}`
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
