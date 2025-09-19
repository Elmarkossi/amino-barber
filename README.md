# AMINO BARBER - Backend

## Installation

1. Node.js >= 18
2. Clone into `amino-backend/`
3. `npm install`
4. Copy `.env.example` to `.env` and fill values (Twilio/SMTP optional)
5. Put frontend `index.html` and `assets/` into `public/`
6. `npm start` (or `node server.js`)
7. API available at `http://localhost:3000/api/...`

## Endpoints

- `GET /api/slots?date=YYYY-MM-DD` -> list slots with status (available/reserved/cancelled)
- `POST /api/reservations` -> create reservation {fullname,phone,password,service,date,time_slot}
- `POST /api/customer/login` -> {phone,password} -> returns reservations for that phone matching password
- `POST /api/customer/update` -> {phone,password,id,new_date,new_time,new_service} -> modify
- `POST /api/customer/delete` -> {phone,password,id} -> cancel
- `GET /api/reviews` -> list reviews
- `POST /api/reviews` -> create review {name,rating,comment}
- Admin:
  - `GET /api/admin/reservations` (headers: x-admin-phone, x-admin-pass)
  - `POST /api/admin/update` (headers + {id,date,time_slot,service})
  - `POST /api/admin/delete` (headers + {id})

## Features

- Passwords hashed with bcrypt
- Twilio SMS and Nodemailer emails to barber and clients (if configured)
- Confirmation link sent to barber with CONFIRM and CALL actions
- Cron job sends daily report at 20:00 (TZ from `.env`)
- SQLite DB persisted in `db/reservations.db`

## Notes

- In production use HTTPS and stronger auth (JWT/session) for admin.
