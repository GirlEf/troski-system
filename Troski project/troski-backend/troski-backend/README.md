# Troski Backend API

**Version:** 1.0.0  
**Stack:** Node.js · Express · MongoDB · JWT  
**Product:** Adinkra Express — Project Troski

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Set up environment
cp .env.example .env
# Edit .env with your MongoDB URI and JWT secret

# 3. Seed sample data (optional)
npm run seed

# 4. Start development server
npm run dev
```

Server runs at: `http://localhost:5000`

---

## Environment Variables

| Variable | Description | Example |
|---|---|---|
| `PORT` | Server port | `5000` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://localhost:27017/troski` |
| `JWT_SECRET` | Secret for signing tokens | `your_secret_here` |
| `JWT_EXPIRES_IN` | Token expiry | `7d` |
| `NODE_ENV` | Environment | `development` |

---

## Authentication

All protected routes require a `Bearer` token in the `Authorization` header:

```
Authorization: Bearer <your_jwt_token>
```

Tokens are returned on register and login.

---

## API Endpoints

### Health Check

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/health` | No | Server status check |

**Response:**
```json
{
  "success": true,
  "message": "Troski API is running",
  "version": "1.0.0",
  "timestamp": "2026-03-31T10:00:00.000Z"
}
```

---

### Auth — `/api/auth`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | No | Register a new driver |
| POST | `/api/auth/login` | No | Login and get token |
| POST | `/api/auth/logout` | Yes | Set driver offline |
| GET | `/api/auth/me` | Yes | Get current driver profile |

#### POST `/api/auth/register`
```json
{
  "name": "Kweku Mensah",
  "phone": "0244000001",
  "password": "password123",
  "vehicleType": "trotro",
  "route": "Madina → Circle",
  "licencePlate": "GR-1234-24",
  "momoNumber": "0244000001",
  "momoProvider": "mtn"
}
```

**vehicleType:** `trotro` | `taxi` | `bus` | `other`  
**momoProvider:** `mtn` | `vodafone` | `airteltigo`

**Response:**
```json
{
  "success": true,
  "token": "<jwt_token>",
  "driver": {
    "_id": "...",
    "name": "Kweku Mensah",
    "troskiId": "TRK-KM-0001",
    "qrCodeUrl": "data:image/png;base64,...",
    ...
  }
}
```

#### POST `/api/auth/login`
```json
{
  "phone": "0244000001",
  "password": "password123"
}
```

---

### Drivers — `/api/drivers`

All routes require authentication.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/drivers/profile` | Yes | Get driver profile |
| PATCH | `/api/drivers/profile` | Yes | Update profile fields |
| GET | `/api/drivers/qr` | Yes | Get QR code (base64 image) |
| PATCH | `/api/drivers/status` | Yes | Toggle online/offline |

#### PATCH `/api/drivers/profile`
```json
{
  "route": "Accra → Tema",
  "momoNumber": "0244000002",
  "momoProvider": "vodafone"
}
```
Updatable fields: `name`, `route`, `licencePlate`, `momoNumber`, `momoProvider`, `vehicleType`

#### PATCH `/api/drivers/status`
```json
{ "isOnline": true }
```
Omit `isOnline` to toggle current status.

---

### Transactions — `/api/transactions`

All routes require authentication.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/transactions` | Yes | Record a new payment |
| POST | `/api/transactions/sync` | Yes | Bulk sync offline transactions |
| GET | `/api/transactions` | Yes | Get transaction history |
| GET | `/api/transactions/:id` | Yes | Get single transaction |

#### POST `/api/transactions`
```json
{
  "amount": 5.50,
  "method": "momo",
  "provider": "mtn",
  "route": "Madina → Circle",
  "passengerPhone": "0200000001",
  "isOffline": false
}
```
**method:** `momo` | `qr` | `ussd` | `cash`  
**provider:** `mtn` | `vodafone` | `airteltigo` | `none`

#### POST `/api/transactions/sync` (Offline Queue)
```json
{
  "transactions": [
    {
      "amount": 3.00,
      "method": "qr",
      "route": "Circle → Lapaz",
      "reference": "TRK-1234567890-ABC12"
    }
  ]
}
```

#### GET `/api/transactions`

Query parameters:

| Param | Type | Description |
|---|---|---|
| `page` | number | Page number (default: 1) |
| `limit` | number | Results per page (default: 20) |
| `method` | string | Filter by method |
| `status` | string | Filter by status |
| `from` | ISO date | Start date filter |
| `to` | ISO date | End date filter |

**Example:** `GET /api/transactions?method=momo&from=2026-03-01&page=1`

---

### Earnings — `/api/earnings`

All routes require authentication.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/earnings/summary` | Yes | Today / week / month / all-time totals |
| GET | `/api/earnings/daily` | Yes | Daily breakdown (last N days) |
| GET | `/api/earnings/methods` | Yes | Breakdown by payment method |

#### GET `/api/earnings/summary`
```json
{
  "success": true,
  "summary": {
    "today":   { "total": 23.50, "trips": 6 },
    "week":    { "total": 782.00, "trips": 48 },
    "month":   { "total": 2841.00, "trips": 218 },
    "allTime": { "total": 9200.00, "trips": 654 }
  }
}
```

#### GET `/api/earnings/daily?days=7`
```json
{
  "success": true,
  "days": 7,
  "breakdown": [
    { "_id": { "year": 2026, "month": 3, "day": 25 }, "total": 87.50, "trips": 12 },
    ...
  ]
}
```

#### GET `/api/earnings/methods`
```json
{
  "success": true,
  "breakdown": [
    { "method": "momo", "total": 450.00, "trips": 98, "percentage": 48 },
    { "method": "qr",   "total": 262.00, "trips": 60, "percentage": 28 },
    { "method": "ussd", "total": 140.00, "trips": 38, "percentage": 15 },
    { "method": "cash", "total": 84.00,  "trips": 22, "percentage": 9  }
  ]
}
```

---

### Notifications — `/api/notifications`

All routes require authentication.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/notifications` | Yes | Get all notifications + unread count |
| PATCH | `/api/notifications/read-all` | Yes | Mark all as read |
| PATCH | `/api/notifications/:id/read` | Yes | Mark one as read |

#### GET `/api/notifications`
```json
{
  "success": true,
  "unreadCount": 2,
  "notifications": [
    {
      "_id": "...",
      "type": "payment_received",
      "title": "Payment Received",
      "message": "GHS 5.50 received via MOMO — Madina → Circle",
      "amount": 5.50,
      "isRead": false,
      "createdAt": "2026-03-31T09:14:00.000Z"
    }
  ]
}
```

---

## Error Responses

All errors follow this structure:

```json
{
  "success": false,
  "message": "Descriptive error message"
}
```

| Status | Meaning |
|---|---|
| 400 | Bad request / validation error |
| 401 | Unauthenticated — missing or invalid token |
| 403 | Forbidden — account deactivated |
| 404 | Resource not found |
| 409 | Conflict — e.g. phone already registered |
| 429 | Rate limit exceeded |
| 500 | Internal server error |

---

## Project Structure

```
troski-backend/
├── package.json
├── .env.example
└── src/
    ├── server.js               ← Entry point
    ├── app.js                  ← Express app + middleware
    ├── db/
    │   ├── connect.js          ← MongoDB connection
    │   └── seed.js             ← Sample data seeder
    ├── models/
    │   ├── Driver.js           ← Driver schema
    │   ├── Transaction.js      ← Payment record schema
    │   └── Notification.js     ← In-app alert schema
    ├── middleware/
    │   └── auth.js             ← JWT protection middleware
    ├── controllers/
    │   ├── authController.js
    │   ├── driverController.js
    │   ├── transactionController.js
    │   ├── earningsController.js
    │   └── notificationController.js
    ├── routes/
    │   ├── auth.js
    │   ├── drivers.js
    │   ├── transactions.js
    │   ├── earnings.js
    │   └── notifications.js
    └── utils/
        └── token.js            ← JWT generator
```

---

## Next Steps

- [ ] Connect to MTN MoMo API (sandbox first)
- [ ] Connect to Vodafone Cash & AirtelTigo APIs
- [ ] Add WebSocket support for real-time payment push notifications
- [ ] Integrate USSD gateway (Africa's Talking)
- [ ] Add admin dashboard routes
- [ ] Write unit tests (Jest)
- [ ] Deploy to Railway or Render
