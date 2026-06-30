/**
 * Report Type Enums and Type Definitions
 */

export enum ReportType {
  SALES_REPORT = "sales_report",
  CANCELLED_ORDERS_REPORT = "cancelled_orders_report",
  REFUNDS_REPORT = "refunds_report",
  INVENTORY_REPORT = "inventory_report",
  CUSTOMERS_REPORT = "customers_report",
  ABANDONED_CART_REPORT = "abandoned_cart_report",
}

export enum ReportStatus {
  PENDING = "pending",
  PROCESSING = "processing",
  COMPLETED = "completed",
  FAILED = "failed",
}

export interface ReportFilters {
  [key: string]: any;
  start_date?: string;
  end_date?: string;
  region_id?: string;
  sales_channel_id?: string;
}

export interface GeneratedFileMeta {
  fileName: string;
  filePath: string;
  generatedAt: Date;
  rowCount?: number;
}

export interface CreateReportInput {
  report_type: ReportType;
  filters?: ReportFilters;
  created_by: string;
}
