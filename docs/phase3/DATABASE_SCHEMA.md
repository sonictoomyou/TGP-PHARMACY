# Database schema

The Phase 2 and Phase 3 ERDs document the design. The source migrations under `server/database/migrations` are the reference for exact table definitions and constraints.

| Area | Core entities |
|---|---|
| Identity and audit | users, activity_logs |
| Catalog and stock | products, batches, suppliers |
| Purchasing and receiving | purchase_orders, purchase_order_items, stock_ins, stock_in_items |
| Sales and payments | sales, sale_items, payments, discounts |
| Adjustments and returns | stock_adjustments, sale_returns |

Products may have multiple stock batches. Sale and purchase headers have line items. Payments are recorded against sales. Audit entries associate actions with users. Later proposed migrations add controlled disposition, benefit and exchange evidence, preferences, and linked receiving. Their presence in source does not establish that a migration applies to a particular database. Review the migration set and target separately.
