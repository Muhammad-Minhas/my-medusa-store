import { ReportGenerator } from "./report-generator.interface";
import { GeneratedFileMeta, ReportFilters } from "../types";
import { CsvWriter } from "../utils/csv-writer";
import { MedusaContainer } from "@medusajs/framework";

/**
 * CancelledOrdersReportGenerator
 * Generates a CSV report of cancelled orders with cancellation details.
 *
 * Business logic:
 * - Query cancelled orders within date range
 * - Extract order, customer, and cancellation info
 * - Stream CSV to storage
 */
export class CancelledOrdersReportGenerator implements ReportGenerator {
  private container: MedusaContainer;

  constructor(container: MedusaContainer) {
    this.container = container;
  }

  async generate(filters: ReportFilters): Promise<GeneratedFileMeta> {
    const logger = this.container.resolve("logger");
    const query = this.container.resolve("query");

    logger.info(`[CancelledOrdersReportGenerator] Starting cancelled orders report`);

    // Query cancelled orders
    const orders = await query.graph({
      entity: "order",
      fields: [
        "id",
        "display_id",
        "status",
        "total",
        "canceled_at",
        "created_at",
        "customer.email",
        "customer.first_name",
        "customer.last_name",
      ],
      filters: {
        status: "canceled",
        ...(filters.start_date && {
          canceled_at: { $gte: new Date(filters.start_date) },
        }),
        ...(filters.end_date && {
          canceled_at: { $lte: new Date(filters.end_date) },
        }),
      },
    });

    logger.info(
      `[CancelledOrdersReportGenerator] Found ${orders?.data?.length || 0} cancelled orders`
    );

    // Define CSV headers
    const headers = [
      "Order ID",
      "Customer Name",
      "Customer Email",
      "Order Total",
      "Created Date",
      "Cancelled Date",
    ];

    // Prepare CSV rows
    const rows = (orders?.data || []).map((order: any) => [
      order.display_id || order.id,
      `${order.customer?.first_name || ""} ${order.customer?.last_name || ""}`.trim() ||
        "N/A",
      order.customer?.email || "N/A",
      (order.total / 100).toFixed(2),
      new Date(order.created_at).toISOString().split("T")[0],
      order.canceled_at
        ? new Date(order.canceled_at).toISOString().split("T")[0]
        : "N/A",
    ]);

    // Generate CSV file
    const csvWriter = new CsvWriter();
    const fileName = this.generateFileName("cancelled-orders");
    const fileMeta = await csvWriter.writeToCsv(fileName, headers, rows);

    logger.info(
      `[CancelledOrdersReportGenerator] Completed. File: ${fileMeta.fileName}, Rows: ${rows.length}`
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
