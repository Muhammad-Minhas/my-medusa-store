import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from "typeorm";
import { ReportStatus, ReportType, ReportFilters } from "../types";

/**
 * Report Entity
 * A single table with report_type enum and status enum.
 * Replaces polymorphism, STI, or separate tables per report type.
 */
@Entity("reports")
export class Report {
  @PrimaryColumn()
  id: string;

  @Column({
    type: "enum",
    enum: ReportType,
  })
  report_type: ReportType;

  @Column({
    type: "enum",
    enum: ReportStatus,
    default: ReportStatus.PENDING,
  })
  status: ReportStatus;

  @Column({ type: "varchar", nullable: true })
  file_name?: string;

  @Column({ type: "varchar", nullable: true })
  file_path?: string;

  @Column({ type: "timestamp", nullable: true })
  generated_at?: Date;

  @Column({ type: "jsonb", nullable: true })
  filters?: ReportFilters;

  @Column({ type: "varchar" })
  created_by: string;

  @Column({ type: "text", nullable: true })
  error_message?: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  // ==================
  // Helper Methods
  // ==================

  isSalesReport(): boolean {
    return this.report_type === ReportType.SALES_REPORT;
  }

  isCancelledOrdersReport(): boolean {
    return this.report_type === ReportType.CANCELLED_ORDERS_REPORT;
  }

  isRefundsReport(): boolean {
    return this.report_type === ReportType.REFUNDS_REPORT;
  }

  isInventoryReport(): boolean {
    return this.report_type === ReportType.INVENTORY_REPORT;
  }

  isCustomersReport(): boolean {
    return this.report_type === ReportType.CUSTOMERS_REPORT;
  }

  isAbandonedCartReport(): boolean {
    return this.report_type === ReportType.ABANDONED_CART_REPORT;
  }

  isPending(): boolean {
    return this.status === ReportStatus.PENDING;
  }

  isProcessing(): boolean {
    return this.status === ReportStatus.PROCESSING;
  }

  isCompleted(): boolean {
    return this.status === ReportStatus.COMPLETED;
  }

  isFailed(): boolean {
    return this.status === ReportStatus.FAILED;
  }

  canStartProcessing(): boolean {
    return this.isPending();
  }

  hasFile(): boolean {
    return !!this.file_path && !!this.file_name;
  }
}
