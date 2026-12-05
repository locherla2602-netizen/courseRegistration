# Course Waitlist Design Specification

## Scope and service boundary

The application manages registration for one course offering. It supports enrollment,
dropping an enrollment, and promoting an eligible student from the waitlist.

`CourseRegistrationService` owns the business rules and in-memory state. It exposes
operations to enroll, drop, and inspect enrollment and waitlist state. The Express
router calls the service and maps its results to HTTP responses. The application
entry point reads configuration and constructs the offering and service.

## Data model

| Model | Purpose |
|---|---|
| Student | Stores a student ID and completed prerequisite course IDs. |
| CourseOffering | Defines the offering ID, seat capacity, and required prerequisite. |
| Enrollment | Associates an enrolled student with the offering. |
| WaitlistEntry | Associates a waiting student with the offering. |

Enrollments and waitlist entries are stored in separate maps keyed by student ID.
The waitlist map preserves insertion order. Capacity is a positive safe integer.

## HTTP API

| Method and path | Behavior |
|---|---|
| `GET /health` | Returns `200` when the server is ready. |
| `GET /api/course-offering` | Returns capacity, available seats, enrollments, and the ordered waitlist. |
| `POST /api/course-offering/enrollments/:studentId` | Returns `201` for enrollment, `202` for waitlisting, or a result-specific error. |
| `DELETE /api/course-offering/enrollments/:studentId` | Returns `200` for a successful drop, with the promoted student ID or `null`. |

Enrollment returns `409` for a duplicate request, `422` for an ineligible student,
`400` for a malformed ID, and `404` for an unknown student. Drop returns `400` for a
malformed ID and `404` when the student has no active enrollment.

## Prerequisite and waitlist assumptions

A student is eligible when their current `completedCourseIds` includes the offering's
`prerequisiteCourseId`. Eligibility is checked before creating a new enrollment or
waitlist entry and checked again when selecting a student for promotion.

A successful drop promotes the earliest currently eligible student in FIFO order.
An ineligible student is skipped for that promotion and retains their original queue
position. If every waiting student is ineligible, the seat remains available.

A change in eligibility alone does not trigger promotion. If an eligible student
requests enrollment while a seat is already vacant, eligible students already on the
waitlist receive priority. A student who previously dropped can request enrollment again.

## Invariants

- Active enrollments never exceed capacity.
- A student has at most one active record across enrollment and the waitlist.
- Promotion removes the selected waitlist entry and creates an enrollment.
- Duplicate requests and rejected drops preserve enrollment and waitlist state.
- Unpromoted waitlist entries retain their relative order.

## Concurrency and persistence

Each service operation is synchronous and has no asynchronous gap between checking
capacity and updating the in-memory maps. A single Node.js process therefore runs each
state transition to completion before handling another service operation on that instance.

This design uses one process and one service instance. It has no database transaction
or cross-process lock. A future multi-process deployment would need a shared data store,
a transaction covering the capacity check and state update, and uniqueness constraints.
Competing requests for the final seat should be tested against that implementation.

## Tradeoffs and limitations

Restarting the server resets enrollment and waitlist state. Demo student data is local
to the application. Promotion scans the waitlist for the first eligible student, which
keeps the implementation simple for one offering. API tests that mutate state use one
flow for dependent actions because the test server shares a service instance.