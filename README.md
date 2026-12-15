# Ledgerly — GST invoicing & CRM

**Live demo → [https://utkarshcodes-dev.github.io/ledgerly/](https://utkarshcodes-dev.github.io/ledgerly/)**

Ledgerly is an invoicing and client-management app for freelancers and small studios in India. It works offline, keeps data in the browser and needs no sign-up.

![Ledgerly dashboard](docs/preview.png)

## Features
- **Dashboard:** animated KPIs, 12-month cash-flow chart (collected vs invoiced), invoice status donut, top clients and an activity feed.
- **Invoices:**
  - Line-item editor with drag-to-reorder, quick "Net 7/15/30" due dates and a live A4 preview.
  - Tax is worked out automatically: **CGST + SGST** for same-state clients, **IGST** for inter-state ones.
  - Each invoice shows its **amount in words** (Indian numbering: lakh, crore) and a **UPI scan-to-pay QR code**.
  - Print or save as PDF from a dedicated print stylesheet. Duplicate, mark sent or paid, bulk "mark as paid", CSV export.
- **Clients (CRM):** client cards with billed and outstanding totals, tags, and a GSTIN check. A detail drawer shows each client's invoices and deals.
- **Pipeline:** a drag-and-drop deal board (Lead → Proposal → Negotiation → Won/Lost), plus a weighted forecast and win rate.
- **Workflow:** command palette (`Ctrl/⌘ + K`), light/dark theme, toasts, JSON backup and restore, responsive layout.

## Tech
React 19, TypeScript, Vite, Recharts, lucide-react and qrcode. State is kept in a reducer and saved to `localStorage`. Routing uses the URL hash, so it works on static hosting.

## Run locally
```bash
npm install
npm run dev
```
Pushes to `main` are deployed to GitHub Pages by `.github/workflows/deploy.yml`.

> Demo data is generated and labelled in the app. Nothing is sent to a server.

Built by **[Utkarsh Singh](https://utkarshcodes.dev)** · MIT licence
