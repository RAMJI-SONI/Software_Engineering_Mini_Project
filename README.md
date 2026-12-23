# UniERP - Enterprise ERP Portal

A web-based Enterprise Resource Planning (ERP) portal for a mid-sized manufacturing company. It brings Inventory, Procurement, Finance, HR and Payroll, and Sales into one platform with role-based access.

This is the version deployed at https://unierp-portal.embarko.app (v1.4.0). It is a Software Engineering lab mini project. It covers the SRS, design, a working application, testing and documentation, and it is based on the lab experiments 1 to 8 (SDLC, SRS, requirements, use case, class/object, sequence/activity, DFD and architecture).

---

## 1. Project files

| File | Purpose |
|---|---|
| `index.html` | Page shell. Loads `style.css` and `app.js`. |
| `style.css` | All styling: dark and light themes, responsive layout, vertical sidebar (slide-in menu on phones), table-to-card layout on small screens, login-page animation. |
| `app.js` | All application code: data layer, service classes (business rules), screens, theme switch, automated tests. |
| `unierp-single.html` | The same app as one self-contained file (use this if a viewer cannot load separate files). |
| `README.md` | This document. |

Tech stack: plain HTML, CSS and JavaScript (ES2020 classes). No framework, no build step, no server.

## 2. How to run

1. Keep `index.html`, `style.css` and `app.js` together in the same folder.
2. Double-click `index.html` to open it in a browser (Chrome, Edge, Firefox, Safari).
3. Tap Log in (the Admin account is pre-filled), pick another role from the Demo accounts buttons, or choose "Create account".

If a preview tool shows a blank page for `index.html`, it is not loading the other two files. Open it in a normal browser, or use `unierp-single.html`.

To publish it, upload the three files (or just `unierp-single.html` renamed to `index.html`) to any static host.

## 3. Built-in accounts

The login screen shows these as clickable buttons under the login box (tap one to fill in its email), and the form starts pre-filled with the Admin account. Password for all: `Demo@1234`.

| Email | Role |
|---|---|
| admin@unierp.com | Admin |
| hr@unierp.com | HR Manager |
| inventory@unierp.com | Inventory Manager |
| procurement@unierp.com | Procurement Officer |
| manager@unierp.com | Manager |
| finance@unierp.com | Finance Officer |
| sales@unierp.com | Sales Executive |
| employee@unierp.com | Employee |

New accounts created from the login page get the Employee role. An Admin can change any user's role on the Admin page.

## 4. Features by module

**User and Admin (FR1-FR3, FR20):** secure login, profile name in the sidebar, account creation with password rules (8+ characters), role assignment by the Admin, audit log of important actions (stock changes, approvals, payments, payroll).

**Inventory (FR4-FR7):** item records (code, name, category, price, reorder level), stock per plant (Pune and Lucknow), low-stock alerts, add, edit and delete items, stock transfer between plants with validation.

**Procurement (FR8-FR10):** vendor records, purchase orders with up to three item lines and automatic totals, approval flow (Pending Approval, then Approved or Rejected with a reason), goods receipt on an approved order that raises stock and creates a purchase invoice automatically.

**Finance (FR11-FR13):** invoices for sales and purchases, payments with Unpaid / Partial / Paid status, receivable and payable totals, department-wise expenses.

**HR and Payroll (FR14-FR17):** daily attendance marking (one per day), leave requests with a balance check, approval or rejection with a reason, monthly payroll (basic + 20% allowances - 12% deductions), salary slip view. Employees see only their own records.

**Sales (FR18):** customers and sales orders. Confirming an order checks and deducts stock and raises a sales invoice.

**Dashboard (FR19):** key numbers (items, low stock, pending orders and leaves, unpaid invoices, sales, expenses), a stock-by-item chart and an alerts list that depends on the user's role.

**Docs and Tests page:** SRS summary, design summary and a button that runs the 16 automated test cases.

## 5. Role permissions

Menu access:

| Role | Pages |
|---|---|
| Admin | All pages |
| HR Manager | Dashboard, HR and Payroll, Docs |
| Inventory Manager | Dashboard, Inventory, Docs |
| Procurement Officer | Dashboard, Inventory (view), Procurement, Docs |
| Manager | Dashboard, Inventory, Procurement, Finance, HR and Payroll, Sales, Docs |
| Finance Officer | Dashboard, Finance, Docs |
| Sales Executive | Dashboard, Sales, Inventory (view), Docs |
| Employee | Dashboard, HR and Payroll (own records), Docs |

Actions:

| Action | Allowed roles |
|---|---|
| Add, edit, delete items, transfer stock | Inventory Manager, Admin |
| Create purchase orders, add vendors, receive goods | Procurement Officer, Admin |
| Approve or reject purchase orders | Manager, Admin |
| Record payments, add expenses | Finance Officer, Admin |
| Approve or reject leave, see all HR records | HR Manager, Manager, Admin |
| Generate payroll | HR Manager, Admin |
| Create sales orders, add customers | Sales Executive, Admin |
| Change user roles, view audit log | Admin |

## 6. Software design

**SDLC model:** Incremental, in four increments: (1) Login, roles, Inventory; (2) Procurement, Finance; (3) HR, Payroll; (4) Sales, dashboards.

**Architecture (layered):**

1. Presentation layer: the screens and forms in `app.js`, styled by `style.css`.
2. Business layer: service classes that hold all rules.
3. Data access layer: the `Repo` class, which loads and saves data.
4. Storage: the browser's `localStorage`.

**OOP structure in `app.js`:**

- `Svc` is the base class that gives every service access to the repository (abstraction).
- `InventoryService`, `FinanceService`, `ProcurementService`, `HRService`, `PayrollService`, `SalesService` and `Auth` extend `Svc` (inheritance).
- Each service keeps its own rules inside its methods, for example `InventoryService.transfer()`, `ProcurementService.receive()` and `HRService.apply()` (encapsulation).
- `Repo` is the only class that touches storage.

**Key flows:**

- Purchase order created, Manager approves, goods received, stock rises, purchase invoice raised.
- Leave applied, balance checked, HR decides, balance deducted on approval.
- Sales order created, stock checked and deducted, sales invoice raised.

## 7. Requirements covered

Functional requirements FR1-FR20 are implemented module by module (section 4). Non-functional requirements:

| Requirement | How it is met |
|---|---|
| Role-based access | Menu and action checks per role |
| Usability | Consistent screens, light and dark themes, mobile-friendly layout |
| Auditability | Audit log for approvals, payments, stock changes, payroll |
| Data integrity | Validation (no negative stock, no overpayment, no duplicate payroll or item codes) |
| Maintainability | Separate service classes per module |
| Compatibility | Works in current Chrome, Edge, Firefox and Safari, on phone, tablet and laptop |

## 8. Testing

Open **Docs and Tests** and press **Run tests**. The 16 test cases run on a scratch copy of the data and do not change your records.

| ID | Check |
|---|---|
| TC1 | Valid login succeeds |
| TC2 | Wrong password rejected |
| TC3 | Low-stock flag on Steel Rod |
| TC4 | Stock transfer moves quantity |
| TC5 | Over-transfer blocked |
| TC6 | PO approve and receive raises stock and invoice |
| TC7 | Receiving an unapproved PO blocked |
| TC8 | Leave over balance blocked |
| TC9 | Leave approval deducts balance |
| TC10 | Sales order deducts stock and raises invoice |
| TC11 | Overselling blocked |
| TC12 | Payroll net = basic x 1.2 - 12% |
| TC13 | Duplicate payroll run blocked |
| TC14 | Full payment marks invoice Paid |
| TC15 | Overpayment blocked |
| TC16 | Duplicate item code blocked |

## 9. User interface notes

- Dark theme by default with a light theme. Use the eye icon (login page top right, or sidebar bottom) to switch. The choice is remembered.
- The sidebar is a vertical menu on every screen. On phones it opens from the menu button at the top left.
- On narrow screens, tables turn into labelled blocks, one per row, so nothing scrolls sideways.
- Animations are short and switch off for people who prefer reduced motion.

## 10. Limitations

- Data is stored in the browser only (`localStorage`). It is not shared between devices or users, and clearing browser data removes it.
- Passwords are stored as plain text. This is acceptable for a classroom demo, but a real system needs a server with hashed passwords and a database.
- There is no email or SMS, no payment gateway, no file export and no printing of salary slips.
- Purchase orders are limited to three item lines in the form.

## 11. Future scope

- Server and database (for example Node.js with PostgreSQL) with hashed passwords and real sessions.
- Biometric or QR attendance, vendor and customer portals, forecasting dashboards.
- Export to CSV and PDF, GST and tax integration, multi-branch and multi-language support.

## 12. Author

Ramji Soni - B.Tech CSE, Software Engineering Lab mini project.
