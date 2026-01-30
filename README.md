# Amber Loom Dashboard

Internal business dashboard for the Amber Loom clothing brand - Managing hoodie inventory, orders, leads, and sales performance.

## 📊 Project Status

**Code Status:** ✅ 100% Complete - All files present and validated
**Database Setup:** ⏳ Pending - Waiting for Supabase connection
**Dependencies:** ⏳ Need to run `npm install`

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Database
Update `.env` file with your Supabase credentials:
```env
DATABASE_URL=postgresql://postgres:[YOUR-PASSWORD]@db.trxuflmlapdhujlpnaie.supabase.co:5432/postgres
```

### 3. Setup Database Schema
```bash
npm run db:push
```

### 4. Start Development Server
```bash
npm run dev
```
Visit: `http://localhost:5000`

---

## 📁 Project Structure

```
├── client/                 # Frontend React application
│   ├── src/
│   │   ├── components/    # UI components (shadcn/ui + custom)
│   │   ├── pages/         # Dashboard, Inventory, Orders, Leads
│   │   ├── hooks/         # Custom React hooks
│   │   └── lib/           # Utilities and query client
│   └── index.html
│
├── server/                # Backend Express server
│   ├── index.ts          # Server entry point
│   ├── routes.ts         # API endpoints
│   ├── storage.ts        # Database operations
│   ├── db.ts             # Database connection
│   ├── vite.ts           # Vite dev server integration
│   └── static.ts         # Static file serving
│
├── shared/
│   └── schema.ts         # Drizzle ORM schema (8 tables)
│
├── migrations/           # Database migrations (will be created)
└── attached_assets/      # Static assets
```

---

## 🛠️ Tech Stack

- **Frontend:** React 18 + TypeScript + Vite
- **Styling:** Tailwind CSS + shadcn/ui (47 components)
- **Backend:** Express.js + Node.js
- **Database:** PostgreSQL (Supabase)
- **ORM:** Drizzle ORM
- **Routing:** Wouter
- **State:** TanStack Query (React Query)
- **Charts:** Recharts
- **Forms:** React Hook Form + Zod validation

---

## 📋 Features

### Dashboard Page
- Real-time metrics: Total stock, orders, revenue, average order value
- Interactive inventory charts by color and size
- Team performance tracking with progress bars
- Lead pipeline visualization with status breakdown
- Quick stock overview cards

### Inventory Page
- Complete inventory table with inline editing
- Filter by color, embroidery status, and size
- Low stock indicators
- Real-time stock updates

### Orders Page
- Create orders with multiple line items
- Customer and manufacturer tracking
- Multi-select team member assignment
- Automatic stock validation and inventory sync
- Search and sort functionality

### Leads Page (CRM)
- Full lead management pipeline
- Status tracking: Talking → Purchase Order → Fulfilling
- Follow-up date scheduling
- Team member assignment
- Estimated quantity and value tracking

---

## 🗄️ Database Schema

### Tables (8 total):
1. **hoodie_variants** - Product variants (color, embroidery, price)
2. **inventory** - Stock levels by variant and size (XS-XXL)
3. **orders** - Customer orders with manufacturer details
4. **order_items** - Line items in orders
5. **closers** - Sales team: Ishaq, Talha, Tamim, Yaqoob
6. **order_closers** - Many-to-many: orders ↔ closers
7. **leads** - CRM leads with status pipeline
8. **lead_closers** - Many-to-many: leads ↔ closers

---

## 🔌 API Endpoints

```
GET    /api/dashboard           # Dashboard metrics
GET    /api/hoodie-variants     # All product variants
GET    /api/inventory           # All inventory items
PATCH  /api/inventory/:id       # Update stock quantity
GET    /api/closers             # Sales team members
GET    /api/orders              # All orders with details
POST   /api/orders              # Create new order
GET    /api/leads               # All leads with details
POST   /api/leads               # Create new lead
PATCH  /api/leads/:id           # Update lead
```

---

## 📦 NPM Scripts

```bash
npm run dev       # Start development server (port 5000)
npm run build     # Build for production
npm run start     # Run production build
npm run check     # TypeScript type checking
npm run db:push   # Sync schema to database
```

---

## 🔧 Configuration Files

- ✅ `package.json` - Dependencies (76 packages)
- ✅ `tsconfig.json` - TypeScript configuration
- ✅ `vite.config.ts` - Vite bundler settings
- ✅ `tailwind.config.ts` - Tailwind CSS theme
- ✅ `drizzle.config.ts` - Database ORM config
- ✅ `components.json` - shadcn/ui configuration
- ✅ `.env` - Environment variables (needs your password)
- ✅ `.env.example` - Environment template

---

## 📚 Documentation Files

- **SETUP.md** - Detailed setup instructions
- **EXTRACTION-INSTRUCTIONS.md** - How to extract schema from Replit
- **extract-schema.sql** - Complete schema extraction script
- **extract-schema-simple.sql** - Simple extraction queries
- **replit.md** - Original Replit documentation

---

## ⚠️ Current Status & Next Steps

### ✅ Completed:
- All source code files validated and present
- Environment configuration files created
- Migration folder structure created
- Supabase project URL configured
- Git security configured (.gitignore updated)

### ⏳ Pending - Need from You:
1. **Supabase Database Password**
   - Location: Supabase Dashboard → Settings → Database
   - Update in `.env` file

2. **Run Schema Extraction from Replit**
   - Use `extract-schema.sql` in Replit SQL Editor
   - Send results back for migration creation

### 🎯 Once I Have Both:
I will create the database migrations and get everything running!

---

## 🎨 Design Features

- Professional color palette optimized for data visualization
- Responsive design (mobile-friendly)
- Dark mode support ready (via Tailwind)
- Smooth animations and transitions
- Accessible UI components (ARIA compliant)

---

## 🔒 Security

- Environment variables protected in `.gitignore`
- SQL injection prevention via Drizzle ORM
- Input validation with Zod schemas
- CORS and security headers configured

---

## 📞 Support

Need help? Check:
1. **SETUP.md** - Step-by-step setup guide
2. **EXTRACTION-INSTRUCTIONS.md** - Database extraction help
3. Original **replit.md** - Feature documentation

---

## 📄 License

MIT License - For internal use by Amber Loom
