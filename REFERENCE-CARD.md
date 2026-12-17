# BookMe Landing Platform — Complete Reference Card

> Print-friendly cheat sheet for daily use.
> Keep this alongside you while working in the admin panel.

---

## 🔑 Login & Getting In

| URL | Purpose |
|-----|---------|
| `/login` | Admin login page |
| `/setup` | First-time setup wizard |
| `/dashboard` | Main dashboard |
| `/customer-portal` | Customer booking portal |

**Default admin:** `admin@bookme.local` (password shown in terminal at first start)

---

## 📋 Every Admin Panel Section

### 📊 Dashboard
- View today's bookings, visitors, and revenue
- Recent activity feed
- Quick stats for the last 7/30 days

### 📄 Pages
- **Page Templates** — Browse and use pre-built templates
- **+ New Page** — Create a blank page or pick a template
- **Page Editor** — Add/remove/reorder sections, edit content
- **SEO tab** — Meta title, description, OG image, canonical URL
- **Style tab** — Colors, fonts, backgrounds
- **Preview** — See how it looks before publishing
- **Publish** — Make the page live

**40+ Section Types:**
Hero, About, Features, Services, Gallery, Testimonials, Pricing, FAQ,
Contact Form, Booking Form, Chat Widget, Countdown Timer, CTA Banner,
Video Embed, Team, Blog Posts, Logo Cloud, Stats, Newsletter, Footer,
Popups, Sticky Bar, Section Divider, Spacer, Custom Code, Map, Reviews,
Social Proof, Comparison Table, Case Study, Resources, Partners

### 📅 Bookings
- **Calendar View** — Daily/Weekly/Monthly calendar
- **List View** — All bookings in a table
- **Filters** — By date, service, staff, status
- **Actions** — Reschedule, Cancel, Complete, Add Notes
- **Export** — Download as CSV

### 🔧 Services
- **+ New Service** — Name, duration, price, description
- **Categories** — Group services
- **Buffer Time** — Minutes between appointments
- **Active/Inactive** — Toggle availability

### 👥 Staff
- **+ New Staff** — Name, email, phone, role, services
- **Schedule** — Individual availability settings
- **Time Off** — Request/approve time off
- **Calendar Sync** — iCal feed URL for Google/Outlook/Apple Calendar
- **Color Code** — Assign calendar colors per staff member

### 📋 Leads
- **All Leads** — View, filter, sort
- **Lead Source** — Track where each lead came from
- **Assign** — Assign to team members
- **Convert** — Convert to Contact when qualified

### 👤 Contacts (CRM)
- **All Contacts** — Searchable list
- **Contact Profile** — Details, timeline, notes, bookings, purchases
- **Tags** — VIP, Lead, Customer, Do Not Contact
- **Segments** — Smart groups (dynamic)
- **Export** — CSV export

### 💼 Deals (Pipeline)
- **Pipelines** — Create custom sales pipelines
- **Stages** — New, Qualified, Proposal, Won, Lost
- **Deal Value** — Track revenue per deal
- **Drag & Drop** — Move deals between stages

### 🛒 E-Commerce
- **Products** — Name, price, images, description, stock, SKU
- **Categories** — Group products
- **Orders** — Status, tracking, invoices, refunds
- **Coupons** — Percentage or fixed discounts, usage limits
- **Reviews** — Customer product reviews
- **Shipping** — Flat rate, free shipping, weight-based
- **Payments** — Transaction history

### 💬 Chat
- **Conversations** — Live chat with website visitors
- **Wizard Builder** — Build conversational forms
- **Chat Widgets** — Deploy on pages
- **Templates** — Quick reply templates
- **Bot Flows** — Automated conversation paths

### 📣 Campaigns
- **Email Campaigns** — Design, send, track
- **SMS Campaigns** — Bulk SMS
- **WhatsApp Broadcasts** — Bulk messages
- **Drip Campaigns** — Automated sequences
- **Templates** — Save reusable campaign templates

### 📱 Social Media
- **Connected Accounts** — Facebook, Instagram, Twitter, LinkedIn, etc.
- **Post Composer** — Write once, post everywhere
- **Scheduler** — Schedule posts for later
- **Calendar** — Visual posting calendar
- **Analytics** — Engagement per post

### 🔍 SEO Suite
- **Meta Tags** — Auto-generate or custom
- **Sitemap** — Auto-generated XML sitemap
- **Robots.txt** — Configure search engine crawling
- **Google Search Console** — Connect for insights
- **Breadcrumbs** — Enable structured navigation
- **Schema Markup** — Auto-generate structured data

### 📈 Analytics
- **Overview** — Visits, conversions, revenue
- **Pages** — Per-page performance
- **Sources** — Traffic sources breakdown
- **Funnel** — Booking conversion funnel
- **Revenue** — Revenue trends and breakdowns
- **Staff Performance** — Per-staff metrics

### ⚙️ Settings
- **General** — Business name, timezone, currency, language
- **Email** — SMTP settings, test email
- **WhatsApp** — Connection and templates
- **Payments** — Stripe, Razorpay, PayPal config
- **Calendar** — Google Meet, Outlook integration
- **Integrations** — Connect third-party services
- **Security** — 2FA, IP whitelist, session settings
- **Branding** — Logo, colors, white-label options
- **Notifications** — Email/SMS/WhatsApp/Push notification rules
- **Domain** — Custom domain and SSL
- **Backups** — Manual backup, restore

---

## 🗓️ Booking Flow (End to End)

```
Customer                    System                     Admin
   │                           │                          │
   │── Visit Page ───────────>│                          │
   │<── Sees Landing Page ────│                          │
   │                           │                          │
   │── Fill Booking Form ────>│                          │
   │<── Pick Date/Time ───────│                          │
   │                           │── Check Availability ───>│
   │                           │<── Slots Returned ───────│
   │<── Shows Available Slots─│                          │
   │                           │                          │
   │── Submit Booking ───────>│                          │
   │                           │── Create Booking ───────>│
   │                           │── Send Confirmation ────>│
   │                           │  (Email + WhatsApp)      │
   │<── Confirmation Page ────│                          │
   │                           │                          │
   │   (Before appointment)    │                          │
   │                           │── Send Reminder ────────>│
   │                           │  (1hr/24hr/1wk before)   │
   │                           │                          │
   │<── Receives Reminder ────│                          │
   │                           │                          │
   │── Appointment Happens ─────────────────────────────>│
   │                           │                          │
   │                           │<── Mark Complete ────────│
   │                           │                          │
```

---

## 🔔 Notification Types

| Event | Email | WhatsApp | SMS | In-App |
|-------|-------|----------|-----|--------|
| Booking Confirmed | ✅ | ✅ | ✅ | ✅ |
| Booking Reminder (1h) | ✅ | ✅ | ✅ | ✅ |
| Booking Reminder (24h) | ✅ | ✅ | ✅ | ✅ |
| Booking Cancelled | ✅ | ✅ | ❌ | ✅ |
| New Lead Received | ✅ | ❌ | ❌ | ✅ |
| Payment Received | ✅ | ❌ | ❌ | ✅ |
| Review Request | ✅ | ✅ | ❌ | ✅ |
| Follow-up Due | ✅ | ❌ | ❌ | ✅ |
| New Chat Message | ❌ | ❌ | ❌ | ✅ |

---

## 🗺️ URL Map

| URL | Access | Purpose |
|-----|--------|---------|
| `/` | Public | Default landing page |
| `/login` | Public | Admin login |
| `/setup` | Public | Setup wizard |
| `/dashboard` | Admin | Dashboard |
| `/pages` | Admin | Page management |
| `/bookings` | Admin | Booking management |
| `/services` | Admin | Services |
| `/staff` | Admin | Team management |
| `/crm` | Admin | CRM hub |
| `/ecommerce` | Admin | E-commerce |
| `/campaigns` | Admin | Marketing campaigns |
| `/chat` | Admin | Chat center |
| `/analytics` | Admin | Analytics |
| `/settings` | Admin | Settings |
| `/p/:slug` | Public | Published landing page |
| `/book/:serviceId` | Public | Public booking page |
| `/customer-portal` | Public | Customer dashboard |

---

## 🎨 Customization Quick Reference

### Change Colors

```
Settings → Branding
├── Primary Color      (buttons, links, accents)
├── Secondary Color    (headers, highlights)
├── Background Color   (page background)
└── Text Color         (body text)
```

### Change Font

```
Settings → Branding → Font Family
├── Inter (default)
├── Roboto
├── Open Sans
├── Lato
├── Montserrat
├── Poppins
└── Custom (upload or link Google Font)
```

### Upload Logo

```
Settings → Branding
├── Admin Logo         (top of admin panel)
├── Public Logo        (shows on customer-facing pages)
└── Favicon            (browser tab icon)
```

### Custom CSS

Any page editor → Advanced tab → Custom CSS

```css
/* Example: Rounded buttons */
.btn-primary {
  border-radius: 50px;
}

/* Example: Custom font size */
.hero-title {
  font-size: 4rem !important;
}
```

---

## 📱 Mobile Support

- ✅ Admin panel is fully responsive (works on phones/tablets)
- ✅ Landing pages are mobile-optimized
- ✅ Customer booking portal is mobile-friendly
- ✅ Chat widget works on all devices
- ✅ QR code booking links for mobile

---

## 🔑 Admin Roles

| Role | Permissions |
|------|-------------|
| **Owner/Admin** | Full access to everything |
| **Manager** | Manage bookings, services, staff, campaigns. No settings. |
| **Staff** | View own bookings, own schedule, customer contacts |
| **Viewer** | Read-only access to reports and dashboards |

---

## ⚡ Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl/Cmd + K` | Quick search (pages, bookings, contacts) |
| `Ctrl/Cmd + N` | Create new (context-aware) |
| `Ctrl/Cmd + S` | Save (in editors) |
| `Esc` | Close modal / cancel action |
| `/` | Focus search bar |
