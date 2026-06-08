# The Daily Scroll - Backend

This is the backend API service for **The Daily Scroll** application. It is a standalone Node.js and Express project built with TypeScript, featuring a PostgreSQL database connected via Drizzle ORM.

## Architecture

This project is decoupled from the frontend, meaning it runs entirely on its own.
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM
- **Validation**: Zod (shared schemas found in `src/shared/api-zod`)
- **Logging**: Pino

## Prerequisites

Make sure you have the following installed on your machine:
- **Node.js** (v18 or higher)
- **pnpm** (install via `npm install -g pnpm`)
- **PostgreSQL** (running locally or a connection string to a hosted database)

## Environment Setup

You need to set up the environment variables before running the application.

1. Ensure the `.env` file is present in the root of the `The_daily_scroll_backend` directory.
2. The `.env` file should contain your database connection string and any other required secrets.
   ```env
   DATABASE_URL=postgres://user:password@localhost:5432/thedailyscroll
   PORT=5000
   ```

## Installation

1. Navigate to the backend directory:
   ```bash
   cd D:\The_Daily_Scroll\The_daily_scroll_backend
   ```
2. Install the project dependencies using pnpm:
   ```bash
   pnpm install
   ```

*(Note: If you receive a warning about ignored build scripts during installation, you can run `pnpm approve-builds` followed by `pnpm install` to allow tools like `esbuild` to download their required binaries).*

## Database Setup

Before starting the server, ensure your database is up to date:
1. Push the Drizzle schema to your PostgreSQL database:
   ```bash
   pnpm run db:push
   ```

## Running the Application

**Development Mode:**
To run the server in development mode with hot-reloading:
```bash
pnpm run dev
```
The server will typically start on `http://localhost:5000` (or whatever port is specified in your `.env`).

**Production Mode:**
To build and start the server for production:
```bash
pnpm run build
pnpm run start
```

## Available Scripts

- `pnpm run dev`: Starts the development server using `tsx`.
- `pnpm run build`: Compiles the TypeScript source code using `esbuild` into the `dist/` directory.
- `pnpm run start`: Runs the compiled JavaScript from the `dist/` directory.
- `pnpm run db:push`: Pushes the current Drizzle schema state to the database.
- `pnpm run db:studio`: Opens Drizzle Studio, a visual database browser for your local data.
