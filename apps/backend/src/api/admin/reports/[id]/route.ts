import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";

/**
 * GET /admin/reports/:id
 * Get a single report by ID
 *
 * Response:
 * {
 *   "report": {
 *     "id": "rpt_...",
 *     "report_type": "sales_report",
 *     "status": "completed",
 *     "file_name": "sales-report-2026-06-23.csv",
 *     "file_path": "storage/reports/sales-report-2026-06-23.csv",
 *     "generated_at": "2026-06-23T10:30:00Z",
 *     "filters": { "start_date": "2026-01-01", "end_date": "2026-01-31" },
 *     "created_by": "user_...",
 *     "error_message": null,
 *     "created_at": "2026-06-23T10:00:00Z",
 *     "updated_at": "2026-06-23T10:30:00Z"
 *   }
 * }
 */
export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const container = req.scope;
  const reportService = container.resolve("reportService");
  const { id } = req.params;

  try {
    const report = await reportService.findById(id);

    if (!report) {
      return res.status(404).json({
        message: `Report not found: ${id}`,
      });
    }

    res.json({ report });
  } catch (error) {
    res.status(400).json({
      message: "Failed to fetch report",
      error: error.message,
    });
  }
}
