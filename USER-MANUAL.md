# BookMe Landing Platform — User Manual

> A complete guide for first-time users. No technical knowledge required.

---

## Table of Contents

1. [What Is This Platform?](#1-what-is-this-platform)
2. [System Requirements](#2-system-requirements)
3. [Installation — 3 Simple Methods](#3-installation--3-simple-methods)
4. [First-Time Setup](#4-first-time-setup)
5. [The Admin Panel Overview](#5-the-admin-panel-overview)
6. [Building Your First Landing Page](#6-building-your-first-landing-page)
7. [Setting Up Booking & Scheduling](#7-setting-up-booking--scheduling)
8. [Connecting WhatsApp](#8-connecting-whatsapp)
9. [Managing Bookings & Appointments](#9-managing-bookings--appointments)
10. [Using the Chat Wizard](#10-using-the-chat-wizard)
11. [E-Commerce Basics](#11-e-commerce-basics)
12. [CRM & Contact Management](#12-crm--contact-management)
13. [Marketing & Campaigns](#13-marketing--campaigns)
14. [Reports & Analytics](#14-reports--analytics)
15. [Integrations](#15-integrations)
16. [Team & Staff Management](#16-team--staff-management)
17. [Customization & White-Labeling](#17-customization--white-labeling)
18. [Maintenance & Backups](#18-maintenance--backups)
19. [FAQ & Troubleshooting](#19-faq--troubleshooting)

---

## 1. What Is This Platform?

BookMe Landing is an all-in-one business platform that lets you:

| Feature | What It Does |
|---------|-------------|
| **Landing Pages** | Build beautiful, professional pages with a drag-and-drop editor — no coding needed |
| **Booking & Scheduling** | Let customers book appointments online, 24/7, with real-time calendar availability |
| **WhatsApp Integration** | Send booking confirmations, reminders, and chat with customers via WhatsApp |
| **Chat Wizard** | AI-powered conversational forms that guide visitors through booking |
| **E-Commerce** | Sell products online with cart, payments, invoices, and shipping |
| **CRM** | Manage contacts, leads, deals, and customer relationships in one place |
| **Marketing** | Run email, SMS, and WhatsApp campaigns with automation |
| **Analytics** | Track visitors, bookings, revenue, and user behavior with built-in dashboards |

**Everything is managed from one admin panel.** No need for 10 different tools.

---

## 2. System Requirements

### Minimum (for up to 500 bookings/month)

- **CPU:** 1 core
- **RAM:** 2 GB
- **Storage:** 20 GB
- **OS:** Any Linux (Ubuntu 20.04+ recommended), macOS, or Windows
- **Node.js:** Version 22 or newer

### Recommended (for 500+ bookings/month)

- **CPU:** 2 cores
- **RAM:** 4 GB
- **Storage:** 50 GB SSD
- **OS:** Ubuntu 22.04 LTS

### For Your Local Computer (Testing)

- **Any modern computer** (Mac, Windows PC, or Linux)
- **Node.js 22+** (download from [nodejs.org](https://nodejs.org))
- A web browser (Chrome, Firefox, Safari, or Edge)

---

## 3. Installation — 3 Simple Methods

Choose the method that matches your situation.

### Method A: One-Click Script (Recommended for VPS/Cloud)

```bash
# 1. Upload the bookme-landing folder to your server
# 2. SSH into your server
# 3. Run:
cd /path/to/bookme-landing
bash deploy/setup-server.sh
```

This script automatically:
- Installs Node.js, PM2, Nginx
- Configures firewall and security
- Sets up log rotation and daily backups
- Installs monitoring (optional)

Then start the platform:
```bash
# Install dependencies
cd /opt/bookme-landing/backend && npm install --production
cd ../frontend && npm install && npm run build

# Start the server
pm2 start backend/server.js --name bookme
pm2 save && pm2 startup
```

### Method B: Docker (Easiest for Experts)

```bash
cd /path/to/bookme-landing

# Set your JWT secret in .env first (see Section 4)
docker-compose up -d
```

### Method C: Manual (Best for Learning)

Follow the step-by-step guide in [SETUP.md](SETUP.md).

### After Installation — Get Access

The first time the server starts, it prints admin credentials in the terminal:

```
┌────────────────────────────────────────────────┐
│  Email:    admin@bookme.local                   │
│  Password: a7F3kQ2x...   ← copy this          │
│  ⚠ Change this password immediately!           │
└────────────────────────────────────────────────┘
```

Open your browser to:
```
http://YOUR_SERVER_IP:3001/login
```

Or if using the development frontend:
```
http://localhost:5173/login
```

---

## 4. First-Time Setup

### Step 1: Log In

Use the admin credentials shown in the terminal. You'll see the **Setup Wizard** automatically.

### Step 2: Business Information

| Field | What to Enter | Example |
|-------|---------------|---------|
| Business Name | Your company or brand name | Acme Consulting |
| Timezone | Your local timezone | America/New_York |
| Currency | Your preferred currency | USD, EUR, INR |
| Language | Platform language | English |

### Step 3: Choose Your Industry

Pick your industry from the dropdown. This automatically configures:
- Pre-built landing page templates
- Booking types (consultation, service, event, etc.)
- Form fields relevant to your business
- CRM pipeline stages
- Tax and invoice settings
- Social media post templates

**Available industries:**
Healthcare, Real Estate, Education, E-Commerce, Legal, Finance,
Restaurant, Beauty & Wellness, Fitness, Travel, Photography,
Consulting, SaaS, Events, and 25+ more.

### Step 4: Configure Email

Enter your email sending details so the platform can send booking confirmations and notifications.

**Gmail:**
1. Enable 2FA on your Google account
2. Go to https://myaccount.google.com/apppasswords
3. Generate an "App Password"
4. Enter it in the Setup Wizard

**Other providers:** Use the SMTP settings from your email provider (SendGrid, Mailgun, Outlook, etc.)

### Step 5: Connect WhatsApp (Optional)

To send booking confirmations and reminders via WhatsApp:
1. Create a WhatsApp Business app at https://developers.facebook.com/apps
2. Get your Phone Number ID and Business Account ID
3. Enter them in the Setup Wizard

### Step 6: Complete Setup

Click **Finish**. The dashboard loads with your configured settings.

### Step 7: Change Your Password

**Do this immediately.** Go to **Settings → Admin Settings** → Change Password.

---

## 5. The Admin Panel Overview

After logging in, you see the **Dashboard** with key metrics:

```
┌─────────────────────────────────────────────────────┐
│  👋 Welcome, Admin!                    ⚙ Settings   │
├──────────┬──────────────────────────────────────────┤
│ DASHBOARD│  📊 Today's Stats                        │
│          │  Visitors: 142  Bookings: 8  Revenue: $450│
│ PAGES    │                                           │
│ SERVICES │  📈 Recent Bookings                       │
│ BOOKINGS │  ┌──────┬──────────┬──────┬──────┐       │
│ STAFF    │  │ Name │ Service  │ Date │Time  │       │
│ LEADS    │  ├──────┼──────────┼──────┼──────┤       │
│ CONTACTS │  │ John │ Consult  │ 10/5 │10:00 │       │
│ DEALS    │  │ Sara │ Followup │ 10/6 │14:00 │       │
│ TASKS    │  └──────┴──────────┴──────┴──────┘       │
│ E-COMMERCE│                                          │
│ SOCIAL   │  📅 Today's Schedule                      │
│ CAMPAIGNS│  10:00 — John Doe (Consultation)          │
│ CHAT     │  14:00 — Team Meeting                     │
│ SEO      │                                           │
│ ANALYTICS│                                           │
│ SETTINGS │                                           │
└──────────┴──────────────────────────────────────────┘
```

### Left Sidebar — Quick Reference

| Menu Item | Purpose |
|-----------|---------|
| **Dashboard** | Overview with key metrics, recent bookings, schedule |
| **Pages** | Create and manage landing pages |
| **Services** | Define what customers can book |
| **Bookings** | View and manage all appointments |
| **Staff** | Manage team members and their schedules |
| **Leads** | People who submitted forms or inquiries |
| **Contacts** | Your full customer database |
| **Deals** | Sales pipeline with stages |
| **E-Commerce** | Products, orders, payments |
| **Social** | Schedule social media posts |
| **Campaigns** | Email, SMS, WhatsApp campaigns |
| **Chat** | Live chat with website visitors |
| **SEO Suite** | Search engine optimization tools |
| **Analytics** | Detailed reports and insights |
| **Settings** | Configure everything |

### Top Right Bar

- **Search** — Quickly find any page, booking, or contact
- **Notifications** — Bell icon shows alerts for new bookings, messages, etc.
- **Settings** — Quick access to system configuration

---

## 6. Building Your First Landing Page

### Option A: Use a Template (Fastest — 5 Minutes)

1. Go to **Pages** → **Page Templates**
2. Click **+ New Page**
3. Browse templates by industry or type (Landing, Booking, E-Commerce, Blog)
4. Click **Preview** to see how it looks
5. Click **Use This Template**
6. Edit the content:
   - Click any text to edit it
   - Click images to replace them
   - Use the **Style** panel to change colors, fonts, and spacing
7. Click **SEO** tab to set:
   - Page title (what shows in Google search)
   - Description (the snippet under your title in search)
   - Social sharing image
8. Click **Publish**

Your page is now live at: `http://yourdomain.com/p/your-page-slug`

### Option B: Build from Scratch

1. Go to **Pages** → **+ New Page** → **Blank Page**
2. Add sections by clicking **+ Add Section**:
   - **Hero** — Big headline with a background image/video
   - **Features** — Showcase what makes you unique
   - **Services** — List your services with pricing
   - **Testimonials** — Customer reviews and ratings
   - **Gallery** — Image or video portfolio
   - **Pricing** — Plans and packages
   - **FAQ** — Frequently asked questions
   - **Contact** — Contact form with your details
   - **Booking Form** — Let visitors book appointments
   - **Countdown** — Timer for launches or events
   - **CTA** — Call-to-action button
   - **Footer** — Links, social media, copyright
3. Drag sections to reorder them
4. Click each section to customize:
   - **Content tab** — Change text, images, buttons
   - **Style tab** — Colors, fonts, spacing, backgrounds
   - **Advanced tab** — Custom CSS, animations, visibility rules
5. Save → Preview → Publish

### Page Settings

**General:**
- **Title** — Internal name for the page
- **Slug** — The URL path (e.g., `/my-landing-page`)
- **Status** — Draft, Published, or Scheduled

**SEO:**
- **Meta Title** — Shown in browser tab and search results (max 60 chars)
- **Meta Description** — Shown in search results (max 160 chars)
- **OG Image** — Image shown when sharing on social media
- **Canonical URL** — Set if the same content exists elsewhere

**Style:**
- **Primary Color** — Main brand color
- **Font Family** — Choose from Google Fonts
- **Background** — Solid color, gradient, or image
- **Custom CSS** — Add your own CSS for advanced styling

---

## 7. Setting Up Booking & Scheduling

### Step 1: Create Services

Services are what customers can book.

1. Go to **Services** → **+ New Service**
2. Fill in:
   - **Name:** e.g., "30-Minute Consultation"
   - **Duration:** How long the appointment lasts (in minutes)
   - **Price:** Leave blank for free consultations
   - **Description:** What the service includes
   - **Category:** Group similar services together
   - **Buffer Time:** Minutes between appointments (e.g., 15 min for prep)
3. Click **Save**

### Step 2: Set Your Availability

1. Go to **Bookings** → **Availability**
2. Set weekly schedule:
   - Click a day to toggle it on/off
   - Set start and end times for each active day
   - Add multiple time slots per day if needed
3. Add **Time Off:**
   - Click **+ Add Time Off**
   - Select dates you're unavailable (holidays, vacations)
   - Bookings won't be accepted during these periods
4. Add **Holidays:**
   - Pre-configure recurring holidays (e.g., weekends, public holidays)
5. Save

### Step 3: Add Staff (Optional)

If you have team members who take bookings:

1. Go to **Staff** → **+ New Staff Member**
2. Fill in:
   - **Name, Email, Phone**
   - **Role:** e.g., Consultant, Therapist, Agent
   - **Services:** Which services they offer
   - **Schedule:** Their availability (can override your main schedule)
   - **Color:** For calendar display
3. Click **Save**

Each staff member can:
- Have their own calendar link
- Receive booking notifications
- Manage their own schedule

### Step 4: Link Booking to a Page

1. Go to your landing page editor
2. Add a **Booking Form** section
3. Select the service(s) to offer
4. Optionally restrict to specific staff members
5. Save and publish

Now visitors can book directly from your page!

### Step 5: Test a Booking

1. Open your published page in an incognito browser
2. Fill in the booking form
3. Pick a date and time
4. Submit — you should see a confirmation page
5. Check the admin panel → **Bookings** — the new booking appears

---

## 8. Connecting WhatsApp

WhatsApp lets you send booking confirmations, reminders, and chat with customers.

### Prerequisites

- A WhatsApp Business account
- A Facebook Developer account

### Setup Steps

1. Go to https://developers.facebook.com/apps
2. Create a new app → Select **Business** type
3. Add **WhatsApp** product to your app
4. In your app settings, find:
   - **Phone Number ID**
   - **WhatsApp Business Account ID**
   - **System User Token** (generate in Business Settings)
5. In the admin panel: **Settings → WhatsApp**
6. Paste your credentials
7. Set the **Webhook URL** to: `https://yourdomain.com/api/whatsapp/webhook`
8. Set a **Verify Token** (any random string you choose)
9. In Meta dashboard, set the same Verify Token for your webhook
10. Click **Test Connection**

### What You Can Do

| Feature | Description |
|---------|-------------|
| **Booking Confirmations** | Auto-sent when a customer books |
| **Reminders** | Sent 1 hour, 24 hours, or 1 week before appointments |
| **Follow-ups** | Post-appointment messages |
| **Broadcasts** | Send messages to multiple contacts at once |
| **Chat** | Two-way conversations with customers from the admin panel |

### Configuring Notifications

Go to **Settings → Notifications** → **WhatsApp**:
- Toggle **Booking Confirmation** ON
- Toggle **Reminder** ON → Set how many hours before
- Toggle **Follow-up** ON → Set when to send after the booking
- Toggle **Cancellation** ON

---

## 9. Managing Bookings & Appointments

### The Bookings Page

Go to **Bookings** to see all appointments in a list or calendar view.

**List View:**
- See all bookings with customer name, service, date/time, status
- Filter by date range, service, staff, status
- Click any booking to see full details
- Change status: Confirmed → Completed / Cancelled / No-Show

**Calendar View:**
- Daily, weekly, or monthly view
- Color-coded by service type or staff member
- Click any booking to edit or cancel
- Drag to reschedule (if enabled)

### Booking Actions

For each booking you can:
- **Reschedule** — Change the date/time
- **Cancel** — Send cancellation notification
- **Mark Complete** — Log as done
- **Add Notes** — Internal notes about the appointment
- **Send Reminder** — Manual WhatsApp/Email reminder
- **Create Invoice** — Generate and send an invoice

### Customer Portal

Customers can:
- View their upcoming bookings
- Reschedule or cancel (if you allow it)
- Book new appointments
- Pay invoices online

Access the portal at: `http://yourdomain.com/customer-portal`

### iCal Feeds

Each staff member has a personal iCal feed that syncs with:
- Google Calendar
- Outlook Calendar
- Apple Calendar (iCloud)
- Any calendar app that supports iCal

Find the feed URL in **Staff** → click a staff member → **Calendar Sync**.

---

## 10. Using the Chat Wizard

The Chat Wizard is a conversational form that appears on your landing page.

### How It Works

Instead of a long form, visitors answer questions one at a time, like a conversation:

```
Bot: Hi! 👋 What brings you here today?
User: I need a consultation

Bot: Great! Which service interests you?
[Button: 30-min Free Call] [Button: Full Assessment]

Bot: When would you like to meet?
[Calendar picker]

Bot: What's your name and email?
[Text input]

Bot: You're all set! Your consultation is confirmed for Oct 15, 10:00 AM.
     I've sent a confirmation to john@example.com
```

### Setting Up the Chat Wizard

1. Go to **Chat** → **Wizard Builder**
2. Click **+ New Wizard**
3. Choose a template or start from scratch
4. Build your conversation flow:
   - **Greeting** — First message the bot sends
   - **Questions** — Add question steps (text, multiple choice, date picker, etc.)
   - **Conditions** — Branch based on user answers
   - **Actions** — Create a booking, send to CRM, send WhatsApp message
   - **Closing** — Final message and next steps
5. Test the wizard in the preview panel
6. Save and publish

### Adding the Widget to Your Page

1. In the page editor, add a **Chat Widget** section
2. Select your wizard
3. Configure:
   - **Position:** Bottom-right, bottom-left, or floating button
   - **Color:** Match your brand
   - **Trigger:** Auto-open after X seconds, or on scroll
   - **Welcome Message:** Custom greeting
4. Save and publish

---

## 11. E-Commerce Basics

### Adding Products

1. Go to **E-Commerce** → **Products** → **+ New Product**
2. Fill in:
   - **Name, Description, Price**
   - **Images** — Upload multiple product photos
   - **Category** — Group products
   - **Stock** — Track inventory
   - **SKU** — Product code for inventory management
   - **Weight, Dimensions** — For shipping calculations
   - **Tax Class** — Which tax rate applies
3. Save → Add to your page with a **Product Grid** section

### Managing Orders

Go to **E-Commerce** → **Orders** to:
- See all orders with status (Pending, Processing, Shipped, Delivered, Cancelled)
- Update order status
- Generate invoices
- Process refunds
- Track shipping

### Payment Gateways

Go to **Settings → Payments** to configure:
- **Stripe** — Credit/debit cards
- **Razorpay** — Indian payment methods
- **PayPal** — PayPal and cards

Customers pay securely during checkout. Payments are automatically recorded.

### Coupons & Discounts

1. Go to **E-Commerce** → **Coupons**
2. Click **+ New Coupon**
3. Set:
   - **Code** — e.g., SUMMER20
   - **Type** — Percentage off or fixed amount
   - **Value** — 20% or $10
   - **Minimum order** — Optional minimum spend
   - **Usage limit** — Max number of uses
   - **Expiry date** — When the coupon expires
4. Save — customers enter the code at checkout

---

## 12. CRM & Contact Management

### Contacts

Every person who interacts with your platform (form submissions, bookings, purchases) is automatically added as a contact.

Go to **Contacts** to:
- **View all contacts** with their details and activity history
- **Add tags** — e.g., "VIP", "Lead", "Customer", "Do Not Contact"
- **Add notes** — Track conversations and preferences
- **See full timeline** — Every interaction, booking, purchase, email

### Leads

Leads are contacts who haven't booked or purchased yet.

Go to **Leads** to:
- View and qualify leads
- Assign leads to team members
- Track lead source (which page/form they came from)
- Move leads through your sales pipeline

### Deals (Sales Pipeline)

1. Go to **Deals**
2. Create pipeline stages: e.g., "New", "Qualified", "Proposal", "Won", "Lost"
3. Drag deals between stages
4. Set deal value and expected close date
5. Track conversion rate and revenue

### Segments

Create smart groups of contacts:

- **All leads from the pricing page**
- **Customers who bought in the last 30 days**
- **VIP contacts with 3+ bookings**

Use segments to target campaigns.

---

## 13. Marketing & Campaigns

### Email Campaigns

1. Go to **Campaigns** → **+ New Campaign**
2. Choose **Email**
3. Select recipients (all contacts, a segment, or specific people)
4. Choose a template or design your email
5. Add subject line, preview text, content
6. Schedule or send immediately
7. Track opens, clicks, and unsubscribes

### SMS Campaigns

1. Go to **Campaigns** → **+ New Campaign** → **SMS**
2. Select recipients
3. Write your message (160 characters or fewer recommended)
4. Schedule or send
5. Track delivery and replies

### WhatsApp Campaigns

1. Go to **Campaigns** → **+ New Campaign** → **WhatsApp**
2. Select recipients
3. Use message templates (pre-approved by Meta)
4. Add personalization: `{name}`, `{service}`, etc.
5. Schedule or send

### Automation (Drip Campaigns)

Set up automated sequences that run when triggers happen:

| Trigger | Action |
|---------|--------|
| New contact added | Send welcome email series |
| Booking confirmed | Send confirmation + reminder |
| No show | Send apology + reschedule link |
| Purchase made | Send thank you + review request |
| Lead created | Follow up in 3 days, 7 days, 14 days |

Go to **Automations** → **+ New Automation** to build these.

### Social Media

1. Go to **Social Media**
2. Connect your accounts (Facebook, Instagram, Twitter, LinkedIn, etc.)
3. Create a post
4. Choose which accounts to post to
5. Schedule for later or publish now

---

## 14. Reports & Analytics

### Dashboard

The main dashboard shows:
- **Today's visitors, bookings, and revenue**
- **Booking conversion rate** (visitors → bookings)
- **Top performing pages**
- **Recent activity feed**

### Analytics

Go to **Analytics** for detailed reports:

| Report | What It Shows |
|--------|--------------|
| **Page Views** | Which pages get the most traffic |
| **Booking Funnel** | How visitors move through your booking flow |
| **Revenue** | Income over time, by service, by staff |
| **Customer Retention** | How many customers return |
| **Lead Sources** | Which pages/campaigns bring the most leads |
| **Staff Performance** | Bookings, ratings, revenue per staff member |

### Exporting Data

Most reports have an **Export** button — download as CSV or PDF for your records.

### Microsoft Clarity

If configured, Clarity shows:
- **Session replays** — Watch how real users navigate your site
- **Heatmaps** — See where people click, scroll, and spend time
- **Insights** — Automatic findings like rage clicks, dead clicks, etc.

Access at https://clarity.microsoft.com (your project).

---

## 15. Integrations

Go to **Settings → Integrations** to connect third-party tools:

| Integration | Purpose |
|-------------|---------|
| **Stripe** | Accept online payments |
| **Google Calendar** | Sync bookings with your calendar |
| **Outlook/M365** | Sync with Outlook calendar |
| **Zoom** | Generate meeting links for bookings |
| **Google Meet** | Generate Google Meet links |
| **Slack** | Get notifications in Slack |
| **Zapier** | Connect to 5000+ apps |
| **QuickBooks** | Sync invoices and revenue |
| **Mailchimp** | Sync contacts for email marketing |
| **HubSpot** | Sync leads and deals |
| **AWS S3** | Store files and images |
| **Google Drive** | Backup data to Drive |
| **Webhooks** | Send data to any custom system |

---

## 16. Team & Staff Management

### Adding Team Members

1. Go to **Settings → Admin Users**
2. Click **+ New Admin/Staff**
3. Choose role:
   - **Admin** — Full access to everything
   - **Manager** — Can manage bookings, services, and staff
   - **Staff** — Can only see their own bookings and schedule
   - **Viewer** — Read-only access
4. Enter name, email, and permissions
5. Send invite — they get an email to set their password

### Staff Scheduling

Each staff member manages their own schedule:
- Set availability (same as your main schedule or custom)
- Block out time off
- Set buffer times between appointments
- Customers book them by name on your page

### Activity Tracking

The **Audit Log** (under Settings) shows every action taken in the system:
- Who logged in and when
- Who changed settings
- Who created/deleted bookings
- Every edit with timestamp

---

## 17. Customization & White-Labeling

### Branding

Go to **Settings → Branding**:

| Setting | What It Changes |
|---------|-----------------|
| **Logo** | Your logo appears in the admin panel and on customer emails |
| **Favicon** | Small icon in the browser tab |
| **Primary Color** | Main brand color across the platform |
| **Font** | Choose your preferred font |
| **Email Template** | Customize booking confirmation emails |
| **SMS Template** | Customize SMS message format |

### Custom Domain

1. In your domain registrar, point your domain to your server's IP address
2. In **Settings → Domain**, enter your domain
3. The platform automatically configures SSL (HTTPS)

### Removing "BookMe" Branding

In **Settings → White Label**:
- Toggle **Remove platform branding** ON
- Upload your own logo
- Customize the login page

---

## 18. Maintenance & Backups

### Automatic Backups

The platform automatically:
- Backs up the database daily at 2:00 AM
- Keeps the last 30 days of backups
- Stores them in the `backups/` folder

### Manual Backup

```bash
cd /var/www/bookme-landing
cp backend/data/bookme.db backups/manual-$(date +%Y%m%d).db
```

### Restore from Backup

1. Stop the server: `pm2 stop bookme`
2. Replace database: `cp backups/bookme-20250922.db backend/data/bookme.db`
3. Restart: `pm2 start bookme`

### Updates

```bash
cd /var/www/bookme-landing
git pull origin main
cd backend && npm install --production
cd ../frontend && npm install && npm run build
pm2 restart bookme
```

### Monitoring

If you installed monitoring during setup:
- **Grafana** (port 3000): Performance dashboards
- **Prometheus** (port 9090): Metrics collection
- **Node Exporter**: Server resource usage

---

## 19. FAQ & Troubleshooting

### "I can't log in / forgot my password"

If you forgot the admin password, you need to reset the database:

```bash
cd backend
rm data/bookme.db
npm start
```

**Warning:** This deletes all your data. Only do this as a last resort. Export your data first if possible.

### "Port 3001 is already in use"

Change the port in `backend/.env`:
```env
PORT=3002
```

### "Emails are not being sent"

1. Check your SMTP settings in **Settings → Email**
2. For Gmail, use an App Password (not your regular password)
3. Click "Send Test Email" to verify
4. Check the server logs for error messages

### "WhatsApp messages are not sending"

1. Make sure you used a **permanent** system user token (not temporary)
2. Check that your WhatsApp Business Account is verified
3. Verify the webhook URL is correct in Meta's dashboard
4. Check that your phone number is properly configured

### "The frontend shows a blank page"

1. Make sure the backend is running
2. Check that `VITE_API_URL` in `frontend/.env` points to the correct backend URL
3. Open browser developer tools (F12) and check the Console tab for errors

### "Bookings are not showing on the calendar"

1. Go to **Services** and make sure the service is **active**
2. Check **Bookings → Availability** — are the dates/times configured?
3. Make sure the calendar timezone matches your timezone in settings

### "How do I backup my data?"

Backups run automatically every night. To manually backup:

```bash
cd /var/www/bookme-landing
cp backend/data/bookme.db backups/bookme-manual-$(date +%Y%m%d).db
```

### "How do I upgrade to a newer version?"

1. Back up your data first
2. Follow the update steps in [DEPLOYMENT.md](DEPLOYMENT.md)
3. Test thoroughly before going live

### "Can I use this on shared hosting (cPanel)?"

Yes. See [DEPLOYMENT.md → Shared Hosting (cPanel)](DEPLOYMENT.md) for step-by-step instructions.

### "Is there a limit on bookings or contacts?"

No. The platform uses SQLite, which handles millions of records. The only limits are your server resources.

### "How do I get support?"

- Check this manual and [SETUP.md](SETUP.md) first
- Check [QUICKSTART.md](QUICKSTART.md) for quick answers
- For technical issues, see the troubleshooting section above
- For API questions, see [docs/API.md](docs/API.md)

---

## Quick Reference Card

| I Want To... | Go To... |
|-------------|----------|
| Create a landing page | Pages → + New Page |
| Add a booking form | Page editor → + Add Section → Booking Form |
| Set my availability | Bookings → Availability |
| Create a service | Services → + New Service |
| See all bookings | Bookings |
| Connect WhatsApp | Settings → WhatsApp |
| Send an email campaign | Campaigns → + New Campaign → Email |
| See who booked | Bookings or Analytics |
| Add a team member | Settings → Admin Users |
| Change my password | Settings → Admin Settings |
| Export data | Any report page → Export button |
| Back up the database | Backups folder or cron job |
| View the website | http://yourdomain.com |
| Login to admin | http://yourdomain.com/login |
