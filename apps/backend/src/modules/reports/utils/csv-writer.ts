import * as fs from "fs";
import * as path from "path";
import { GeneratedFileMeta } from "../types";

/**
 * CsvWriter Utility
 * Handles CSV file generation and storage.
 * Can be extended to support S3, Cloudinary, or other storage backends.
 */
export class CsvWriter {
  private storageDir: string;

  constructor(storageDir: string = "storage/reports") {
    this.storageDir = storageDir;
    // Ensure storage directory exists
    if (!fs.existsSync(this.storageDir)) {
      fs.mkdirSync(this.storageDir, { recursive: true });
    }
  }

  /**
   * Write CSV to file
   * @param fileName - Name of the file (e.g., "sales-report-2026-06-23.csv")
   * @param headers - CSV headers
   * @param rows - Array of rows (each row is an array of strings/numbers)
   */
  async writeToCsv(
    fileName: string,
    headers: (string | number)[],
    rows: (string | number)[][]
  ): Promise<GeneratedFileMeta> {
    const filePath = path.join(this.storageDir, fileName);

    try {
      // Create CSV content
      const csvContent = this.buildCsv(headers, rows);

      // Write to file
      fs.writeFileSync(filePath, csvContent, "utf-8");

      return {
        fileName,
        filePath: filePath,
        generatedAt: new Date(),
        rowCount: rows.length,
      };
    } catch (error) {
      throw new Error(`Failed to write CSV file: ${fileName}. Error: ${error}`);
    }
  }

  /**
   * Build CSV content from headers and rows
   * Handles proper escaping of fields containing commas, quotes, or newlines
   */
  private buildCsv(
    headers: (string | number)[],
    rows: (string | number)[][]
  ): string {
    const escapedHeaders = headers.map((h) => this.escapeCsvField(h));
    const escapedRows = rows.map((row) =>
      row.map((field) => this.escapeCsvField(field))
    );

    const content = [
      escapedHeaders.join(","),
      ...escapedRows.map((row) => row.join(",")),
    ].join("\n");

    return content;
  }

  /**
   * Escape CSV field values
   * Wrap in quotes and escape internal quotes if necessary
   */
  private escapeCsvField(field: string | number): string {
    const fieldStr = String(field);
    if (fieldStr.includes(",") || fieldStr.includes('"') || fieldStr.includes("\n")) {
      return `"${fieldStr.replace(/"/g, '""')}"`;
    }
    return fieldStr;
  }

  /**
   * Delete a CSV file
   */
  deleteFile(filePath: string): void {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }

  /**
   * Get file size in bytes
   */
  getFileSize(filePath: string): number {
    if (fs.existsSync(filePath)) {
      return fs.statSync(filePath).size;
    }
    return 0;
  }
}
