import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import { ReportType } from "../../types";
import { generateReportWorkflow } from "../../workflows/generate-report.workflow";

/**
 * POST /admin/reports/cancelled-orders
 * Create and generate a cancelled orders report
 *
 * Request:
 * {
 *   "start_date": "2026-01-01",
 *   "end_date": "2026-01-31"
 * }
 *
 * Response:
 * {
 *   "report_id": "rpt_...",
 *   "status": "completed",
 *   "download_url": "..."
 * }
 */
export async function POST(req: MedusaRequest, res: MedusaResponse) {
  const { start_date, end_date } = req.body;
  const container = req.scope;

  try {
    const userId = req.user?.id || "anonymous";

    const result = await generateReportWorkflow(container).run({
      input: {
        report_type: ReportType.CANCELLED_ORDERS_REPORT,
        filters: {
          start_date,
          end_date,
        },
        created_by: userId,
      },
    });

    res.json({
      report_id: result.report.id,
      status: result.report.status,
      download_url: result.downloadUrl,
      message: "Cancelled orders report generated successfully",
    });
  } catch (error) {
    res.status(400).json({
      message: "Failed to generate cancelled orders report",
      error: error.message,
    });
  }
}
