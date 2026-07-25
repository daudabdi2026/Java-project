# Event Management System — Frontend

A React + Tailwind CSS frontend for the Spring Boot Event Management System
backend. No backend code was touched — this only adds a UI on top of the
existing API.

## Setup

```bash
npm install
npm run dev
```

The app runs at `http://localhost:5173` by default, which is already
whitelisted in the backend's CORS config (`SecurityConfig.java`).

Make sure the Spring Boot backend is running on `http://localhost:8080`
first (`/api` base path). To point at a different backend URL, copy
`.env.example` to `.env` and edit `VITE_API_BASE_URL`.

## Login

- New accounts can self-register at `/register` (always created as `USER`).
- To get an `ADMIN` account, register normally then update the `role` column
  for that user directly in the database (or have an existing admin change
  it from the Users page).

## Project structure

```
src/
  components/    Reusable UI (Button, Modal, Badge, TicketStub, layout, guards)
  pages/         One component per route
  services/      Axios calls, one file per backend resource
  context/       AuthContext (JWT + current user)
  hooks/         useAuth, useFetch, useDebounce
  utils/         formatters, validators, role helpers
  App.jsx        Routes
  main.jsx       Entry point
```

## What's implemented

- JWT auth (login/register), stored in localStorage, attached to every
  request via an Axios interceptor; expired/invalid tokens force a logout.
- Role-aware navigation and route guards (PrivateRoute, RoleRoute) —
  Attendance, Users, and Reports are admin-only.
- Events: browse, search by title/venue, seat availability, create/edit/
  delete (admin), buy-ticket flow (any user).
- Tickets: list (mine or all), filter by status, QR code display, ticket
  validation, manual issuance (admin).
- Payments: list (mine or all), filter by status, refund, manual entry
  (admin).
- Attendance: check guests in by scanning/pasting a ticket's QR code,
  browse check-in history (admin).
- Users: full CRUD, filter by role (admin).
- Reports: revenue by event and by organizer, with a chart breakdown by
  ticket tier (admin).
- Responsive layout, loading skeletons, empty states, and inline
  validation errors throughout.

## Known simplification

Ticket editing (PUT /tickets/{id}) also requires a qrCode field on the
backend, so an "edit ticket" form was left out in favor of the validate /
delete actions already in the Tickets page — reissuing a ticket is done by
creating a new one.
