# Migration Setup for Reports Module

## How Medusa v2 Migrations Work

Medusa v2 uses **auto-discovery** for entities and **auto-migration** for schema changes. The Reports module includes:

- **Entity Definition**: `models/report.ts` (TypeORM entity with decorators)
- **Auto-Migration**: Medusa CLI detects the entity and generates/runs migrations

## Migration Flow

### 1. Entity Auto-Discovery

When you register the Reports module in `medusa-config.ts`, Medusa scans for TypeORM entities:

```typescript
// In models/report.ts
@Entity("reports")
export class Report {
  @PrimaryColumn() id: string;
  @Column({ type: "enum", enum: ReportType }) report_type: ReportType;
  // ... other columns
}
```

Medusa automatically discovers this entity and tracks schema changes.

### 2. Auto-Generated Migration

When you run:

```bash
cd apps/backend
npm run dev
# or
medusa migrations run
```

Medusa CLI:
1. Compares the current database schema with entity definitions
2. Detects new entities (like `Report`)
3. Generates a migration file: `migrations/1718950800000-CreateReportsTable.ts`
4. Executes the migration

### 3. Migration File (Auto-Generated)

The auto-generated migration will look like:

```typescript
import { MigrationInterface, QueryRunner, Table } from "typeorm";

export class CreateReportsTable1718950800000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: "reports",
        columns: [
          {
            name: "id",
            type: "varchar",
            isPrimary: true,
          },
          {
            name: "report_type",
            type: "enum",
            enum: ["sales_report", "cancelled_orders_report", "refunds_report", ...],
            isNullable: false,
          },
          {
            name: "status",
            type: "enum",
            enum: ["pending", "processing", "completed", "failed"],
            default: "'pending'",
            isNullable: false,
          },
          {
            name: "file_name",
            type: "varchar",
            isNullable: true,
          },
          {
            name: "file_path",
            type: "varchar",
            isNullable: true,
          },
          {
            name: "generated_at",
            type: "timestamp",
            isNullable: true,
          },
          {
            name: "filters",
            type: "jsonb",
            isNullable: true,
          },
          {
            name: "created_by",
            type: "varchar",
            isNullable: false,
          },
          {
            name: "error_message",
            type: "text",
            isNullable: true,
          },
          {
            name: "created_at",
            type: "timestamp",
            default: "CURRENT_TIMESTAMP",
            isNullable: false,
          },
          {
            name: "updated_at",
            type: "timestamp",
            default: "CURRENT_TIMESTAMP",
            onUpdate: "CURRENT_TIMESTAMP",
            isNullable: false,
          },
        ],
        indices: [
          {
            columnNames: ["report_type", "status", "created_at"],
            isUnique: false,
          },
          {
            columnNames: ["created_by", "created_at"],
            isUnique: false,
          },
          {
            columnNames: ["status", "created_at"],
            isUnique: false,
          },
        ],
      })
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable("reports");
  }
}
```

## Manual Migration (If Needed)

If auto-migration doesn't work, manually create the migration:

### Create Migration File

```bash
cd apps/backend
medusa migrations create CreateReportsTable
```

Then edit the generated file to match the schema above.

### Run Migrations

```bash
medusa migrations run
```

### Check Status

```bash
medusa migrations show
```

## Database Schema

The final `reports` table will have:

```sql
CREATE TABLE reports (
  id VARCHAR PRIMARY KEY,
  report_type VARCHAR NOT NULL,  -- ENUM('sales_report', 'cancelled_orders_report', ...)
  status VARCHAR NOT NULL,       -- ENUM('pending', 'processing', 'completed', 'failed')
  file_name VARCHAR,
  file_path VARCHAR,
  generated_at TIMESTAMP NULL,
  filters JSONB,                 -- JSON filters for report generation
  created_by VARCHAR NOT NULL,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  -- Indexes for efficient queries
  INDEX idx_reports_type_status_created (report_type, status, created_at DESC),
  INDEX idx_reports_created_by (created_by, created_at DESC),
  INDEX idx_reports_status (status, created_at DESC)
);
```

## Environment Setup

Ensure your `.env` file has:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/medusa-dev
# or for SQLite:
DATABASE_URL=sqlite://./medusa.db
```

Medusa v2 supports:
- PostgreSQL
- MySQL
- SQLite (development only)

## Troubleshooting

### Migration Not Detected

If Medusa doesn't auto-detect the Report entity:

1. Ensure the entity is exported from `models/report.ts`
2. Check that `@Entity("reports")` decorator is present
3. Manually run: `medusa migrations generate`
4. Run: `medusa migrations run`

### Enum Values Not Recognized

If enum values aren't created in the database:

1. Verify `enum: ReportType` and `enum: ReportStatus` are imported
2. Manually create the enum type in your database:

```sql
CREATE TYPE report_type_enum AS ENUM ('sales_report', 'cancelled_orders_report', ...);
CREATE TYPE report_status_enum AS ENUM ('pending', 'processing', 'completed', 'failed');
```

### Migration Rollback

To revert a migration:

```bash
medusa migrations revert
```

## Next Steps

1. Run `npm run dev` in `apps/backend` to auto-generate and execute migrations
2. Verify the `reports` table exists:
   ```bash
   psql -U user -d medusa-dev -c "SELECT * FROM reports;"
   # or for SQLite:
   sqlite3 medusa.db ".schema reports"
   ```
3. Test API endpoints to create reports

## References

- [Medusa Migrations Docs](https://docs.medusajs.com/learn/fundamentals/database-migrations)
- [TypeORM Migrations](https://typeorm.io/migrations)
- [Entity Definition in TypeORM](https://typeorm.io/entities)
