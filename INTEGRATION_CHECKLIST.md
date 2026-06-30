# Integration Checklist: Reports Module

Complete this checklist to integrate the Reports module into your Medusa project.

## ✅ Phase 1: Setup

- [ ] **Copy module folder**  
  Ensure `apps/backend/src/modules/reports/` exists with all subdirectories

- [ ] **Verify folder structure**  
  Check that all files are present:
  - `models/report.ts`
  - `services/report.service.ts`
  - `generators/*.ts`
  - `workflows/generate-report.workflow.ts`
  - `utils/*.ts`
  - `types/index.ts`
  - `index.ts`

## ✅ Phase 2: Module Registration

- [ ] **Update `medusa-config.ts`**  
  Add the Reports module import and registration:

  ```typescript
  import { reportModule } from './src/modules/reports'
  
  export default defineConfig({
    // ... existing config ...
    modules: [reportModule]  // ADD THIS LINE
  })
  ```

- [ ] **Create storage directory**  
  Create `storage/reports/` directory (or configure in `CsvWriter`):
  ```bash
  mkdir -p storage/reports
  chmod 755 storage/reports
  ```

## ✅ Phase 3: Database

- [ ] **Run migrations**  
  ```bash
  cd apps/backend
  npm run dev
  # Medusa will auto-generate and run migrations
  # or manually:
  medusa migrations run
  ```

- [ ] **Verify table creation**  
  Check that the `reports` table exists:
  ```sql
  SELECT * FROM reports LIMIT 1;
  -- Should return empty, no error
  ```

- [ ] **Verify indexes**  
  ```sql
  SELECT indexname FROM pg_indexes WHERE tablename = 'reports';
  -- Should show idx_reports_type_status_created, etc.
  ```

## ✅ Phase 4: Environment

- [ ] **Set permissions**  
  Ensure `storage/reports/` is writable:
  ```bash
  ls -la storage/reports/
  # Should show rwxr-xr-x permissions
  ```

- [ ] **Check database URL**  
  Verify `.env` has `DATABASE_URL` set correctly

## ✅ Phase 5: API Route Registration

- [ ] **Verify API routes exist**  
  Routes are auto-discovered by Medusa, but check:
  - `apps/backend/src/api/admin/reports/route.ts` (GET list)
  - `apps/backend/src/api/admin/reports/sales/route.ts` (POST create)
  - `apps/backend/src/api/admin/reports/cancelled-orders/route.ts` (POST create)
  - `apps/backend/src/api/admin/reports/[id]/route.ts` (GET single)
  - `apps/backend/src/api/admin/reports/[id]/download/route.ts` (GET download)

- [ ] **Optional: Create additional routes**  
  Add routes for future report types as needed

## ✅ Phase 6: Testing

- [ ] **Start backend**  
  ```bash
  cd apps/backend
  npm run dev
  ```

- [ ] **Check logs**  
  Watch for errors related to migrations or module loading

- [ ] **Test health check**  
  ```bash
  curl http://localhost:9000/health
  ```

- [ ] **Get admin token**  
  Create or obtain an admin JWT token

- [ ] **Test list reports (should be empty)**  
  ```bash
  curl http://localhost:9000/admin/reports \
    -H "Authorization: Bearer YOUR_JWT_TOKEN"
  
  # Expected response:
  # {
  #   "reports": [],
  #   "total": 0,
  #   "limit": 20,
  #   "offset": 0
  # }
  ```

- [ ] **Test create sales report**  
  ```bash
  curl -X POST http://localhost:9000/admin/reports/sales \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer YOUR_JWT_TOKEN" \
    -d '{
      "start_date": "2026-01-01",
      "end_date": "2026-12-31"
    }'
  
  # Expected response:
  # {
  #   "report_id": "rpt_...",
  #   "status": "completed",
  #   "download_url": "storage/reports/sales-report-2026-06-23.csv"
  # }
  ```

- [ ] **Verify CSV file created**  
  ```bash
  ls -la storage/reports/
  # Should show sales-report-YYYY-MM-DD.csv
  
  cat storage/reports/sales-report-YYYY-MM-DD.csv
  # Should show CSV headers and data
  ```

- [ ] **Test get single report**  
  ```bash
  curl http://localhost:9000/admin/reports/rpt_... \
    -H "Authorization: Bearer YOUR_JWT_TOKEN"
  ```

- [ ] **Test download report**  
  ```bash
  curl http://localhost:9000/admin/reports/rpt_.../download \
    -H "Authorization: Bearer YOUR_JWT_TOKEN" \
    -o downloaded-report.csv
  
  cat downloaded-report.csv
  ```

- [ ] **Test cancelled orders report**  
  ```bash
  curl -X POST http://localhost:9000/admin/reports/cancelled-orders \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer YOUR_JWT_TOKEN" \
    -d '{
      "start_date": "2026-01-01",
      "end_date": "2026-12-31"
    }'
  ```

## ✅ Phase 7: Optional Enhancements

- [ ] **Add custom headers to CSV**  
  Edit generator files to customize column names

- [ ] **Add S3 storage backend**  
  Extend `CsvWriter` to upload to S3/Cloudinary

- [ ] **Add event subscribers**  
  Create `subscribers/` folder and listen to `report.completed` events

- [ ] **Add retention job**  
  Schedule a worker to call `reportService.deleteOldReports(30)`

- [ ] **Add email notifications**  
  Emit event on completion and subscribe to send email

- [ ] **Add more report types**  
  Follow the extensibility pattern in `README.md`

## ✅ Phase 8: Production Readiness

- [ ] **Review error handling**  
  Test with invalid date ranges, large datasets, network failures

- [ ] **Test concurrency**  
  Run multiple report requests simultaneously (should not double-process)

- [ ] **Monitor logs**  
  Check `[ReportService]`, `[Workflow]`, `[Generator]` logs

- [ ] **Verify indexes**  
  Check query performance with `EXPLAIN ANALYZE`

- [ ] **Backup strategy**  
  Ensure `storage/reports/` is backed up or consider S3

- [ ] **Cleanup policy**  
  Set retention policy (e.g., delete reports older than 30 days)

- [ ] **Documentation**  
  Update API documentation with report endpoints

- [ ] **Team onboarding**  
  Train team on adding new report types (see README.md)

## 🚀 Quick Start Commands

```bash
# 1. Update config
nano apps/backend/medusa-config.ts
# Add: import { reportModule } from './src/modules/reports'
# Add: modules: [reportModule]

# 2. Create storage folder
mkdir -p apps/backend/storage/reports

# 3. Start backend
cd apps/backend
npm run dev

# 4. In another terminal, test
export JWT_TOKEN="your_admin_token"
export API="http://localhost:9000"

# Create sales report
curl -X POST $API/admin/reports/sales \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -d '{"start_date":"2026-01-01","end_date":"2026-12-31"}'

# List reports
curl $API/admin/reports -H "Authorization: Bearer $JWT_TOKEN"

# Download report
REPORT_ID="rpt_..." # from create response
curl $API/admin/reports/$REPORT_ID/download \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -o report.csv
```

## 🆘 Troubleshooting

| Issue | Solution |
|-------|----------|
| Module not loading | Check `medusa-config.ts` import and registration |
| Migration fails | Verify database connectivity, check `DATABASE_URL` in `.env` |
| 404 on routes | Ensure routes exist in `src/api/admin/reports/` |
| CSV not created | Check `storage/reports/` directory exists and is writable |
| File not found on download | Verify `file_path` in database matches actual file location |
| Generator error | Check logs for specific error, review generator implementation |
| CAS concurrency issue | Rare; indicates race condition, check database constraints |

## 📚 Documentation

- [Full Architecture Guide](./README.md)
- [Adding New Report Types](./README.md#extensibility-adding-a-new-report-type)
- [Migration Guide](./MIGRATIONS.md)
- [API Examples](./README.md#api-endpoints)
- [Testing Guide](./README.md#testing)

## ✅ Sign-Off

- [ ] All checklist items completed
- [ ] All API endpoints working
- [ ] CSV files generating correctly
- [ ] Team trained on adding new reports
- [ ] Ready for production deployment

---

**Need help?** Refer to the comprehensive [README.md](./README.md) or the example [inventory-report.generator.example.ts](./generators/inventory-report.generator.example.ts).
