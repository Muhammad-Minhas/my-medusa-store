import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";

/**
 * GET /admin/reports
 * List all reports with optional filtering
 *
 * Query params:
 * - report_type?: "sales_report" | "cancelled_orders_report" | ...
 * - status?: "pending" | "processing" | "completed" | "failed"
 * - limit?: number (default: 20)
 * - offset?: number (default: 0)
 *
 * Response:
 * {
 *   "reports": [...],
 *   "total": 42,
 *   "limit": 20,
 *   "offset": 0
 * }
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const container = req.scope;
  const reportService = container.resolve("reportService");

  try {
    const { report_type, status, limit = 20, offset = 0 } = req.query;

    const { reports, total } = await reportService.list(
      report_type as any,
      status as any,
      parseInt(limit as string) || 20,
      parseInt(offset as string) || 0
    );

    res.json({
      reports,
      total,
      limit: parseInt(limit as string) || 20,
      offset: parseInt(offset as string) || 0,
    });
  } catch (error) {
    res.status(400).json({
      message: "Failed to list reports",
      error: error.message,
    });
  }
}
