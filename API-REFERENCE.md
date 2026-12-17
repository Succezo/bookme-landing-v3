# BookMe Landing Platform — API Quick Reference

> Complete REST API reference for developers and integrators.
> Base URL: `http://yourdomain.com/api`

---

## Authentication

All protected endpoints require a JWT token. Include it as a Bearer token:

```
Authorization: Bearer <your-jwt-token>
```

Or via cookie: `bookme_token=<token>`

### Get Token

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "admin@bookme.local",
  "password": "your-password"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "...",
    "email": "admin@bookme.local",
    "name": "Admin",
    "role": "admin"
  }
}
```

### Verify Token

```http
GET /api/auth/me
Authorization: Bearer <token>
```

### Refresh Token

```http
POST /api/auth/refresh
```

---

## Response Format

All responses use JSON. Standard format:

**Success:**
```json
{
  "success": true,
  "data": { ... }
}
```

**Error:**
```json
{
  "success": false,
  "error": "Error message here"
}
```

**Paginated list:**
```json
{
  "success": true,
  "data": [...],
  "total": 142,
  "page": 1,
  "limit": 20,
  "totalPages": 8
}
```

---

## API Endpoints

### Authentication

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/login` | Login with email/password |
| POST | `/api/auth/refresh` | Refresh JWT token |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/auth/logout` | Logout |

### Pages (Landing Pages)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/pages` | Admin | List all pages |
| POST | `/api/pages` | Admin | Create new page |
| GET | `/api/pages/:id` | Admin | Get page by ID |
| PUT | `/api/pages/:id` | Admin | Update page |
| DELETE | `/api/pages/:id` | Admin | Delete page |
| GET | `/api/public/pages` | Public | List published pages |
| GET | `/api/public/pages/:slug` | Public | Get page by slug |

### Services

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/services` | Admin | List all services |
| POST | `/api/services` | Admin | Create service |
| GET | `/api/services/:id` | Admin | Get service |
| PUT | `/api/services/:id` | Admin | Update service |
| DELETE | `/api/services/:id` | Admin | Delete service |
| GET | `/api/public/services` | Public | List published services |

### Bookings

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/bookings` | Admin | List all bookings |
| POST | `/api/bookings` | Admin | Create booking (admin) |
| GET | `/api/bookings/:id` | Admin | Get booking details |
| PUT | `/api/bookings/:id` | Admin | Update booking |
| DELETE | `/api/bookings/:id` | Admin | Cancel/delete booking |
| POST | `/api/public/bookings` | Public | Customer creates booking |
| GET | `/api/public/slots` | Public | Get available time slots |
| GET | `/api/public/booking-types` | Public | Get available booking types |

**Query params for `/api/public/slots`:**
- `service_id` (required) — Service to book
- `date` (required) — Date in YYYY-MM-DD format
- `staff_id` (optional) — Specific staff member

### Staff

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/staff` | Admin | List all staff |
| POST | `/api/staff` | Admin | Add staff member |
| GET | `/api/staff/:id` | Admin | Get staff details |
| PUT | `/api/staff/:id` | Admin | Update staff |
| DELETE | `/api/staff/:id` | Admin | Remove staff |
| GET | `/api/public/team` | Public | List team members |

### Calendar & Availability

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/calendar/events` | Admin | List calendar events |
| POST | `/api/calendar/events` | Admin | Create event |
| PUT | `/api/calendar/events/:id` | Admin | Update event |
| DELETE | `/api/calendar/events/:id` | Admin | Delete event |
| GET | `/api/calendar/availability` | Admin | Get availability rules |
| PUT | `/api/calendar/availability` | Admin | Update availability |
| GET | `/api/scheduling/rules` | Admin | Scheduling rules |
| GET | `/api/scheduling/recurring` | Admin | Recurring events |
| GET | `/api/holidays` | Admin | Holiday list |
| POST | `/api/holidays` | Admin | Add holiday |
| GET | `/api/timeoff` | Admin | Staff time-off |
| POST | `/api/timeoff` | Admin | Create time-off |

### Meetings

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/meetings` | Admin | List meetings |
| POST | `/api/meetings` | Admin | Create meeting |
| PUT | `/api/meetings/:id` | Admin | Update meeting |
| DELETE | `/api/meetings/:id` | Admin | Cancel meeting |
| GET | `/api/meetings/providers` | Admin | List providers (Zoom, Meet, Teams) |
| POST | `/api/meetings/providers` | Admin | Add provider |
| GET | `/api/meetings/recordings` | Admin | Meeting recordings |

### Contacts & CRM

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/crm/users` | Admin | List users |
| GET | `/api/crm/contacts` | Admin | CRM contacts |
| POST | `/api/crm/contacts` | Admin | Create contact |
| PUT | `/api/crm/contacts/:id` | Admin | Update contact |
| DELETE | `/api/crm/contacts/:id` | Admin | Delete contact |
| GET | `/api/crm/pipelines` | Admin | Sales pipelines |
| POST | `/api/crm/pipelines` | Admin | Create pipeline |
| GET | `/api/crm/deals` | Admin | Deals list |
| POST | `/api/crm/deals` | Admin | Create deal |
| GET | `/api/crm/segments` | Admin | Contact segments |
| GET | `/api/crm/tags` | Admin | Tags list |
| POST | `/api/crm/tags` | Admin | Create tag |
| GET | `/api/crm/notes` | Admin | Contact notes |
| POST | `/api/crm/notes` | Admin | Add note |
| GET | `/api/crm/tasks` | Admin | CRM tasks |
| POST | `/api/crm/tasks` | Admin | Create task |
| GET | `/api/crm/insights` | Admin | CRM insights |
| GET | `/api/crm/lifecycle` | Admin | Customer lifecycle |
| GET | `/api/crm/activity` | Admin | Activity feed |

### Leads

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/leads` | Admin | All leads |
| PUT | `/api/leads/:id` | Admin | Update lead |
| POST | `/api/leads/:id/convert` | Admin | Convert to contact |

### E-Commerce

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/products` | Admin | All products |
| POST | `/api/products` | Admin | Create product |
| PUT | `/api/products/:id` | Admin | Update product |
| DELETE | `/api/products/:id` | Admin | Delete product |
| GET | `/api/public/products` | Public | Published products |
| GET | `/api/orders` | Admin | All orders |
| GET | `/api/orders/:id` | Admin | Order details |
| PUT | `/api/orders/:id` | Admin | Update order status |
| GET | `/api/cart` | Admin | Shopping cart |
| GET | `/api/inventory` | Admin | Inventory |
| POST | `/api/inventory/adjust` | Admin | Adjust stock |
| GET | `/api/coupons` | Admin | Coupons list |
| POST | `/api/coupons` | Admin | Create coupon |
| GET | `/api/reviews` | Admin | Product reviews |
| GET | `/api/wishlist` | Admin | Wishlist |
| GET | `/api/shipping` | Admin | Shipping rules |
| GET | `/api/payments` | Admin | Payment transactions |

### Communication

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/email-templates` | Admin | Email templates |
| POST | `/api/email-templates` | Admin | Create template |
| GET | `/api/email-logs` | Admin | Email send history |
| POST | `/api/email/send` | Admin | Send email |
| GET | `/api/whatsapp/sessions` | Admin | WhatsApp sessions |
| POST | `/api/whatsapp/sessions` | Admin | Create session |
| GET | `/api/whatsapp/messages` | Admin | WhatsApp messages |
| POST | `/api/whatsapp/send` | Admin | Send WhatsApp message |
| GET | `/api/sms/logs` | Admin | SMS history |
| POST | `/api/sms/send` | Admin | Send SMS |
| GET | `/api/notifications` | Admin | Notification rules |
| GET | `/api/push/subscriptions` | Admin | Push notification subscribers |
| GET | `/api/chat/conversations` | Admin | Chat conversations |

### Marketing

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/campaigns` | Admin | All campaigns |
| POST | `/api/campaigns` | Admin | Create campaign |
| GET | `/api/funnels` | Admin | Sales funnels |
| GET | `/api/automations` | Admin | Automation rules |
| POST | `/api/automations` | Admin | Create automation |
| GET | `/api/landing-pages` | Admin | Landing pages |
| GET | `/api/forms` | Admin | Custom forms |
| POST | `/api/forms` | Admin | Create form |
| GET | `/api/forms/templates` | Admin | Form templates |
| GET | `/api/drip-campaigns` | Admin | Email drip sequences |
| GET | `/api/sms-campaigns` | Admin | SMS campaigns |

### Integrations

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/integrations` | Admin | Connected integrations |
| POST | `/api/integrations` | Admin | Connect integration |
| DELETE | `/api/integrations/:id` | Admin | Disconnect |
| GET | `/api/integrations/available` | Admin | Available integrations |
| GET | `/api/integrations/webhooks` | Admin | Webhook list |
| POST | `/api/integrations/webhooks` | Admin | Create webhook |

### Analytics

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/analytics/dashboard` | Admin | Dashboard metrics |
| GET | `/api/analytics/visits` | Admin | Visit analytics |
| GET | `/api/analytics/conversions` | Admin | Conversion tracking |

### Settings

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/settings` | Admin | All settings |
| PUT | `/api/settings` | Admin | Update settings |
| GET | `/api/admins` | Admin | Admin users list |
| POST | `/api/admins` | Admin | Add admin user |
| GET | `/api/admins/:id` | Admin | Admin details |
| PUT | `/api/admins/:id` | Admin | Update admin |
| DELETE | `/api/admins/:id` | Admin | Remove admin |

### Files & Uploads

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/upload` | Admin | Upload file |
| POST | `/api/media/upload` | Admin | Upload media |
| GET | `/api/media` | Admin | List media files |

---

## Rate Limits

| Endpoint Type | Limit |
|---------------|-------|
| Public API | 100 requests/minute per IP |
| Auth endpoints | 10 requests/minute per IP |
| Admin API | 1000 requests/minute per user |
| File upload | 10MB max per file |

---

## Error Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad request (missing/invalid data) |
| 401 | Not authenticated (no/invalid token) |
| 403 | Forbidden (insufficient permissions) |
| 404 | Not found |
| 429 | Rate limited (too many requests) |
| 500 | Server error |

---

## WebSocket

Connect to: `ws://yourdomain.com/ws`

Authenticate by sending the JWT token on connect:

```javascript
const ws = new WebSocket('ws://yourdomain.com/ws?token=YOUR_JWT');
ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log(data);
};
```

**Events received:**
- `new_booking` — A new booking was made
- `booking_updated` — Booking status changed
- `new_message` — New chat/WhatsApp message
- `new_contact` — New contact submitted
- `notification` — General notification
