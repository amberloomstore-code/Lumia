# Amber Loom Dashboard

Internal business dashboard for the Amber Loom clothing brand.

## Overview

A clean, modern dashboard app for managing hoodie inventory, tracking orders, managing leads, and monitoring sales performance. Built for personal use - no authentication required.

## Tech Stack

- **Frontend**: React + TypeScript + Vite
- **Styling**: Tailwind CSS with professional color palette
- **Backend**: Express.js with Drizzle ORM
- **Database**: PostgreSQL (Neon-backed via Replit)
- **Charts**: Recharts for data visualization

## Database Schema

### Tables
- `hoodie_variants` - Color variants (Black Noir, Alabaster White, Maroon, Navy Blue)
- `inventory` - Stock levels per variant and size (XS-XXL)
- `orders` - Order records with customer name, manufacturer info, totals in QAR
- `order_items` - Line items for each order
- `closers` - Sales team members (Ishaq, Talha, Tamim, Yaqoob)
- `order_closers` - Many-to-many linking orders to closers
- `leads` - Lead/prospect records with status tracking
- `lead_closers` - Many-to-many linking leads to assigned team members

## Features

### Dashboard
- Total stock, orders, revenue, and average order value metrics
- Time period selector (30 days, 6 months, 12 months)
- Interactive bar chart showing inventory by color and size
- Team performance section with progress bars and top performer highlight
- Lead pipeline visualization with status breakdown and estimated value
- Quick stock overview cards with size breakdown per variant
- Professional color palette: Blue (#3B82F6), Green (#10B981), Orange (#F59E0B), Red (#EF4444), Purple (#8B5CF6), Pink (#EC4899)

### Inventory Page
- Full inventory table with filters by color, embroidery, and size
- Inline editing of stock quantities
- Visual indicators for low stock items

### Orders Page
- Create new orders with multiple line items
- Customer name (required field)
- Manufacturer tracking: In-house or Outside manufacturer
- Optional manufacturer name and price per piece for external orders
- Select hoodie variant, size, quantity, and embroidery option
- Multi-select closers for each order
- Stock validation prevents orders exceeding available inventory
- Automatic inventory sync when orders are created
- Search and sort functionality (by date, amount, customer name)
- Recent orders list with expandable item details

### Leads Page
- Full CRM-style lead management
- Lead status tracking: New, Contacted, Negotiating, Won, Lost
- Estimated quantity and value tracking
- Follow-up date scheduling
- Team member assignment
- Search and filter by status
- Inline status updates

## Technical Details

### Closer Statistics
- Revenue and hoodies are distributed equally among closers on the same order
- Example: 10 hoodies with 2 closers = 5 hoodies credited to each

### Aggregation Logic
- Uses nested Map structure (Map<variantId, Map<size, quantity>>) for safe aggregation
- Prevents duplicate line items from bypassing stock limits

## Running the App

```bash
npm run dev
```

The app runs on port 5000 with hot reload enabled.

## Database Commands

```bash
npm run db:push    # Push schema changes to database
```

## Project Structure

```
client/src/
├── components/     # Reusable UI components
├── pages/          # Dashboard, Inventory, Orders, Leads pages
├── hooks/          # Custom React hooks
└── lib/            # Query client and utilities

server/
├── db.ts           # Database connection
├── storage.ts      # Data access layer with transactions
├── routes.ts       # API endpoints
└── index.ts        # Express server setup

shared/
└── schema.ts       # Drizzle schema and TypeScript types
```

## API Endpoints

- `GET /api/dashboard` - Dashboard metrics including lead stats
- `GET /api/hoodie-variants` - All variants
- `GET /api/inventory` - All inventory with variants
- `PATCH /api/inventory/:id` - Update stock quantity
- `GET /api/closers` - All closers
- `GET /api/orders` - All orders with details
- `POST /api/orders` - Create order with validation
- `GET /api/leads` - All leads with details
- `POST /api/leads` - Create new lead
- `PATCH /api/leads/:id` - Update lead
