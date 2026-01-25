# Amber Loom Dashboard

Internal business dashboard for the Amber Loom clothing brand.

## Overview

A clean, modern dashboard app for managing hoodie inventory, tracking orders, and monitoring sales performance. Built for personal use - no authentication required.

## Tech Stack

- **Frontend**: React + TypeScript + Vite
- **Styling**: Tailwind CSS with custom amber/warm theme
- **Backend**: Express.js with Drizzle ORM
- **Database**: PostgreSQL (Neon-backed via Replit)
- **Charts**: Recharts for data visualization

## Database Schema

### Tables
- `hoodie_variants` - Color variants (Black Noir, Alabaster White, Maroon, Navy Blue)
- `inventory` - Stock levels per variant and size (XS-XXL)
- `orders` - Order records with totals in QAR
- `order_items` - Line items for each order
- `closers` - Sales team members (Ishaq, Talha, Tamim, Jakub)
- `order_closers` - Many-to-many linking orders to closers

## Features

### Dashboard
- Total stock metrics with embroidered/plain breakdown
- Revenue and order counts for 30 days, 6 months, 12 months
- Interactive bar chart showing inventory by color and size
- Pie chart for embroidered vs plain stock
- Closer performance chart showing revenue and hoodie counts
- Click on chart bars to view detailed stock breakdown per variant

### Inventory Page
- Full inventory table with filters by color, embroidery, and size
- Inline editing of stock quantities
- Visual indicators for low stock items

### Orders Page
- Create new orders with multiple line items
- Select hoodie variant, size, quantity, and embroidery option
- Multi-select closers for each order
- Stock validation prevents orders exceeding available inventory
- Automatic inventory sync when orders are created
- Recent orders list with expandable item details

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
├── pages/          # Dashboard, Inventory, Orders pages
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

- `GET /api/dashboard` - Dashboard metrics
- `GET /api/hoodie-variants` - All variants
- `GET /api/inventory` - All inventory with variants
- `PATCH /api/inventory/:id` - Update stock quantity
- `GET /api/closers` - All closers
- `GET /api/orders` - All orders with details
- `POST /api/orders` - Create order with validation
