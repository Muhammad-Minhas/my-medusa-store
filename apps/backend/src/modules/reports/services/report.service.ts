import { MedusaContainer } from "@medusajs/framework";
import { Logger } from "@medusajs/framework/utils";
import { Report } from "../models/report";
import {
  CreateReportInput,
  ReportStatus,
  ReportType,
  ReportFilters,
} from "../types";
import { generateEntityId } from "@medusajs/utils";

/**
 * ReportService
 * Responsibilities:
 * - CRUD operations on Report entity
 * - Status transitions (pending -> processing -> completed/failed)
 * - Database-level compare-and-set for concurrency safety
 * - Metadata management
 *
 * This service does NOT contain report-specific logic.
 * All report generation is delegated to generators.
 */
export class ReportService {
  private container: MedusaContainer;
  private logger: Logger;

  constructor(container: MedusaContainer) {
    this.container = container;
    this.logger = container.resolve("logger");
  }

  /**
   * Create a new report record in the database
   */
  async createReport(input: CreateReportInput): Promise<Report> {
    const repo = this.container.resolve("reportRepository");

    const report = repo.create({
      id: generateEntityId("rpt", null),
      report_type: input.report_type,
      status: ReportStatus.PENDING,
      filters: input.filters || {},
      created_by: input.created_by,
      created_at: new Date(),
      updated_at: new Date(),
    });

    const saved = await repo.save(report);

    this.logger.info(
      `[ReportService] Created report ${saved.id} (type: ${saved.report_type})`
    );

    return saved;
  }

  /**
   * Mark report as processing using database compare-and-set
   * This prevents double-processing in concurrent scenarios
   */
  async markProcessing(reportId: string): Promise<boolean> {
    const repo = this.container.resolve("reportRepository");

    const result = await repo
      .createQueryBuilder("report")
      .update(Report)
      .set({ status: ReportStatus.PROCESSING, updated_at: new Date() })
      .where("id = :id", { id: reportId })
      .andWhere("status = :status", { status: ReportStatus.PENDING })
      .execute();

    const updated = result.affected && result.affected > 0;

    if (updated) {
      this.logger.info(`[ReportService] Marked report ${reportId} as processing`);
    } else {
      this.logger.warn(
        `[ReportService] Failed to mark report ${reportId} as processing (CAS failed)`
      );
    }

    return updated;
  }

  /**
   * Mark report as completed and save file metadata
   */
  async markCompleted(
    reportId: string,
    fileName: string,
    filePath: string,
    generatedAt: Date
  ): Promise<Report> {
    const repo = this.container.resolve("reportRepository");

    const report = await repo.findOne(reportId);
    if (!report) {
      throw new Error(`Report not found: ${reportId}`);
    }

    report.status = ReportStatus.COMPLETED;
    report.file_name = fileName;
    report.file_path = filePath;
    report.generated_at = generatedAt;
    report.error_message = null;
    report.updated_at = new Date();

    const saved = await repo.save(report);

    this.logger.info(
      `[ReportService] Marked report ${reportId} as completed. File: ${fileName}`
    );

    return saved;
  }

  /**
   * Mark report as failed and save error message
   */
  async markFailed(reportId: string, errorMessage: string): Promise<Report> {
    const repo = this.container.resolve("reportRepository");

    const report = await repo.findOne(reportId);
    if (!report) {
      throw new Error(`Report not found: ${reportId}`);
    }

    report.status = ReportStatus.FAILED;
    report.error_message = errorMessage;
    report.updated_at = new Date();

    const saved = await repo.save(report);

    this.logger.error(
      `[ReportService] Marked report ${reportId} as failed. Error: ${errorMessage}`
    );

    return saved;
  }

  /**
   * Fetch a single report by ID
   */
  async findById(reportId: string): Promise<Report | null> {
    const repo = this.container.resolve("reportRepository");
    return repo.findOne(reportId);
  }

  /**
   * List reports with optional filtering
   */
  async list(
    reportType?: ReportType,
    status?: ReportStatus,
    limit: number = 20,
    offset: number = 0
  ): Promise<{ reports: Report[]; total: number }> {
    const repo = this.container.resolve("reportRepository");

    let query = repo.createQueryBuilder("report");

    if (reportType) {
      query = query.where("report.report_type = :reportType", { reportType });
    }

    if (status) {
      query = query.andWhere("report.status = :status", { status });
    }

    query = query.orderBy("report.created_at", "DESC").limit(limit).offset(offset);

    const [reports, total] = await query.getManyAndCount();

    return { reports, total };
  }

  /**
   * Get reports by creator
   */
  async listByCreator(
    createdBy: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<{ reports: Report[]; total: number }> {
    const repo = this.container.resolve("reportRepository");

    const [reports, total] = await repo
      .createQueryBuilder("report")
      .where("report.created_by = :createdBy", { createdBy })
      .orderBy("report.created_at", "DESC")
      .limit(limit)
      .offset(offset)
      .getManyAndCount();

    return { reports, total };
  }

  /**
   * Get reports with specific status
   */
  async listByStatus(
    status: ReportStatus,
    limit: number = 20,
    offset: number = 0
  ): Promise<Report[]> {
    const repo = this.container.resolve("reportRepository");

    return repo
      .createQueryBuilder("report")
      .where("report.status = :status", { status })
      .orderBy("report.created_at", "DESC")
      .limit(limit)
      .offset(offset)
      .getMany();
  }

  /**
   * Clean up old completed/failed reports (optional)
   * Can be called by a scheduled job for retention policy
   */
  async deleteOldReports(olderThanDays: number = 30): Promise<number> {
    const repo = this.container.resolve("reportRepository");

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - olderThanDays);

    const result = await repo
      .createQueryBuilder("report")
      .delete()
      .where("report.created_at < :cutoffDate", { cutoffDate })
      .andWhere(
        "report.status IN (:...statuses)",
        {
          statuses: [ReportStatus.COMPLETED, ReportStatus.FAILED],
        }
      )
      .execute();

    this.logger.info(
      `[ReportService] Deleted ${result.affected} old reports (older than ${olderThanDays} days)`
    );

    return result.affected || 0;
  }
}
