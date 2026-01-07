## School Portal (Node.js + Aiven PostgreSQL + OTP Flow)

This project implements a modern school portal with separate Teacher and Student logins, OTP-based password reset, and secure redirect to a reset page after verification.

### Tech Stack
- Backend: Node.js, Express, pg, bcrypt, jsonwebtoken, nodemailer, dotenv, cors
- Database: PostgreSQL (Aiven-hosted)
- Frontend: HTML/CSS/Vanilla JS (responsive, animated role toggle)

### Project Structure
```
backend/
  package.json
  src/
    server.js
    config/
      db.js
      mailer.js
    routes/
      auth.js
    utils/
      jwt.js
      otp.js
    sql/
      schema.sql
    scripts/
      seed.js
frontend/
  index.html
  reset.html
  styles.css
  app.js
  logo.svg
```

### Environment Variables
Create a `.env` file in `backend/` with the following keys:

```
PORT=4000
CORS_ORIGIN=http://localhost:5500,http://127.0.0.1:5500,http://localhost:3000

# Aiven PostgreSQL
DATABASE_URL=postgres://USER:PASSWORD@HOST:PORT/DBNAME
PGSSL=true

# JWT
JWT_SECRET=change-this-secret

# SMTP (optional; leave blank to log OTPs to console)
SMTP_HOST=smtp.yourprovider.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_smtp_user
SMTP_PASS=your_smtp_pass
MAIL_FROM="School Portal" <no-reply@yourschool.com>

SCHOOL_NAME=Your School Name
```

Notes:
- Set `PGSSL=true` for Aiven connections (SSL), `false` for local.
- If SMTP values are not set, OTP emails are logged to the backend console for development.

### Setup
1. Backend
   ```bash
   cd backend
   npm install
   # Create .env (see above)
   npm run seed   # creates tables and inserts mock data
   npm run dev    # starts the backend at http://localhost:4000
   ```

2. Frontend (using a simple static server; you can also open index.html directly)
   - Serve `frontend/` with any static server (e.g., VSCode Live Server).
   - Optional: set the backend base URL in the browser console:
     ```js
     localStorage.setItem('apiBase', 'http://localhost:4000');
     ```

### Core API Endpoints
- `POST /api/auth/login` — Verify credentials `{ identifier, password, role }`
- `POST /api/auth/forgot-password` — Generate + email OTP `{ identifier, role }`
- `POST /api/auth/verify-otp` — Verify OTP, return reset token `{ identifier, role, otp }`
- `POST /api/auth/reset-password` — Reset password `{ token, newPassword }`
- `POST /api/auth/resend-otp` — Resend latest OTP `{ identifier, role }`

Responses:
- Success: `{ success: true, message: "OTP verified", resetToken: "<JWT>" }`
- Error: `{ success: false, message: "Invalid or expired OTP" }`

### Database Schema (PostgreSQL)
Defined in `backend/src/sql/schema.sql` and mirrors the prompt:
- `teachers`, `students`, `password_resets`

### Mock Data (Seed)
`npm run seed` inserts:
- Teacher: `Richa <richa@gmail.com>` password: `Teacher@123`
- Students:
  - `Vadlamudi Puneeth <nanipuneeth00@gmail.com>` password: `Student@123`
  - `Inapakolla Sai Vignesh <saivigneshinapakolla@gmail.com>` password: `Student@123`

### OTP Flow
1. User clicks “Forgot Password?”
2. Enters email/username and role → backend creates OTP (10 min expiry) and emails it
3. User enters OTP → backend verifies and returns a 15-min reset JWT
4. Frontend redirects to `reset.html?token=<jwt>&role=<role>`
5. User sets new password → backend updates hash and returns success
6. Frontend redirects back to login

### Theming & UX
- Toggle between Teacher/Student to switch themes
- Animated transitions, rounded inputs with icons
- Responsive design with simple CSS, mobile friendly

### Deploying with Aiven
- Set `DATABASE_URL` from Aiven console
- Keep `PGSSL=true`
- Configure SMTP provider (or rely on console logs for dev)

### Security Considerations
- Short-lived reset token (15 minutes)
- OTP expires in 10 minutes and is marked used on verify/resend
- Bcrypt for hashing passwords

### Notes
- For a React implementation, the same API can be consumed with fetch or Axios.
```

