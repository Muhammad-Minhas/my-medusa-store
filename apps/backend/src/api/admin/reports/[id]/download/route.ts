import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http";
import * as fs from "fs";
import * as path from "path";

/**
 * GET /admin/reports/:id/download
 * Download a completed report CSV file
 *
 * Response:
 * - 200 with CSV file attachment
 * - 404 if report not found
 * - 400 if report not completed or no file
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

    if (!report.isCompleted()) {
      return res.status(400).json({
        message: `Report is not ready for download. Current status: ${report.status}`,
      });
    }

    if (!report.hasFile()) {
      return res.status(400).json({
        message: "Report has no file available",
      });
    }

    // Serve the file
    const filePath = report.file_path;

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        message: "File not found on disk",
      });
    }

    // Set headers for file download
    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${report.file_name}"`
    );
    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");

    // Stream file to response
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
  } catch (error) {
    res.status(400).json({
      message: "Failed to download report",
      error: error.message,
    });
  }
}
