# Course Waitlist Assessment

A TypeScript and Express service for one course offering. Eligible students can enroll
or join the FIFO waitlist. Dropping an enrollment promotes the earliest currently
eligible student. Students skipped during promotion retain their queue positions.

## Prerequisites

- Node.js 22 or newer
- npm

## Setup and run

From the project root (`courseWaitlistAssignmentPlan/`):

```bash
npm ci
npm run dev
```

The server reads `PORT` (default `3000`) and `COURSE_CAPACITY` (default `1`) from the
process environment. `.env.example` documents these defaults; the app does not load a
`.env` file, so set variables in the shell if you need other values:

```bash
# bash
COURSE_CAPACITY=2 npm run dev
# PowerShell
$env:COURSE_CAPACITY = '2'; npm run dev
```

Verify the server from a second terminal (PowerShell shown; use `curl` elsewhere):

```powershell
Invoke-RestMethod -Uri 'http://127.0.0.1:3000/health'
Invoke-RestMethod -Uri 'http://127.0.0.1:3000/api/course-offering'
```

With the sample data (capacity 1), enroll A, waitlist B, and drop A to see B promoted:

```powershell
$enrollmentUrl = 'http://127.0.0.1:3000/api/course-offering/enrollments'
Invoke-RestMethod -Method Post -Uri "$enrollmentUrl/A"
Invoke-RestMethod -Method Post -Uri "$enrollmentUrl/B"
Invoke-RestMethod -Method Delete -Uri "$enrollmentUrl/A"
```

Demo students: `A` and `B` completed the prerequisite `TS101`; `C` and `D` did not.

## Tests

Stop any manually started server first. Playwright starts its own test server on port
3000 with `COURSE_CAPACITY=1`.

```bash
npm run typecheck   # tsc --noEmit
npm run test:unit   # service tests, no server
npm run test:api    # HTTP tests against the Express app
npm test            # everything
```

API tests share one in-memory server, so the test fixture empties the offering through
the public API before each test. Neither suite needs browser binaries.

## Documentation

- [Design specification](DesignSpecification.md)
- [AI usage and verification record](AI-Usage-Record.md)

## Limitations

The service supports one offering and stores state in memory. Restarting the process
clears all enrollments and waitlist entries. Student prerequisite data is fixed demo data.
The design specification describes the single-process concurrency model and what would
change with shared persistence.
