# AI Usage Record

## Prompts and decisions

Prompts are quoted as typed. Rows 1-4 are the candidate's original working prompts;
row 5 is the fix round.

| # | Prompt used | AI contribution | Disposition | Affected files or decisions |
|---|---|---|---|---|
| 1 | `we can use the typescript with playwrit for this assignemnt` | Suggested TypeScript for the service and Playwright Test for direct service tests. | Accepted. Express API tests were added later. | Service structure, package scripts, Playwright tests. |
| 2 | `STEP 7` | Suggested an insertion-ordered map for the waitlist and distinct results for duplicate requests. | Accepted. | `CourseRegistrationService.ts`, `EnrollmentResult.ts`, `waitlist.spec.ts`. |
| 3 | `and also need write the seperate fixtures and data for playwrite` | Suggested a shared API fixture and a separate scenario data file. | Accepted with an edit: fixture kept at `tests/playwright/fixtures/` (not a `common/api/` subfolder). | API fixture, scenario data, API specs. |
| 4 | `where to modify for the p0,p1 can you give code` | Suggested priority tags and checking duplicate waitlist requests before dropping the enrolled student. | Accepted for the tags; the API flow was kept as already written. | P0/P1 tags, API enrollment flow. |
| 5 | `could you please fix it for me` (after a review found a failing test, missing scripts, and an unfinished record) | Proposed: isolate API tests by emptying the offering through the public API in the fixture; add `test:unit` and `test:api` scripts; pin `COURSE_CAPACITY=1` for the test server; tidy `enroll()`; correct README and `.env.example`. | Accepted. Rejected adding a `/reset` endpoint, because it would add production API surface only for tests. Behaviour of `enroll()` and `drop()` was intentionally left unchanged. | `package.json`, `playwright.config.ts`, `courseRegistration.fixture.ts`, `CourseRegistrationService.ts` (formatting only), `.env.example`, README. |

## Independent verification

Run on the final working tree (Node 22, `npm ci`). No git commit exists for this
version, so there is no commit ID to cite.

| Check | Command | Actual result |
|---|---|---|
| Type checking | `npm run typecheck` | Passed, no errors. |
| Unit tests | `npm run test:unit` | 15 passed. |
| API tests | `npm run test:api` | 7 passed. |
| Full suite | `npm test` | 22 passed, 0 failed. |
| API stability | `npx playwright test tests/playwright/apitest --repeat-each=3` | Passed (state is reset between tests, so repeats do not depend on order). |

Before the fix round, the same suite gave 21 passed and 1 failed. The failing test was
`competing enrollments respect capacity and promote the waiting student`. It asserted an
empty offering, but the preceding API test had already enrolled B in the shared server.

## Review notes

- **Concurrency test:** `Promise.all` over two HTTP requests shows that exactly one
  request gets the seat and the other is waitlisted. It does not exercise a lock,
  because the service is synchronous and Node handles each operation to completion.
  It is a sanity check of that behaviour, not a race-condition proof.
- **FIFO and eligibility:** reviewed `drop.spec.ts`. When B loses eligibility, C is
  promoted and B keeps the front queue position; when B regains eligibility, B is
  promoted next. Capacity 2 promotes one student per drop in order.
- **Duplicates:** a second enroll request returns `already-enrolled` or
  `already-waitlisted` and leaves state unchanged (unit and API tests).
- **Known gap:** prerequisite data cannot change at runtime through the API, so the
  skip-and-retain rule is exercised in tests by mutating the student map. It is a
  defensive rule for future data changes.


## Coding standards supplied to AI

I asked AI to act as a technical architect and explain the implementation step by
step in the chat. I asked for a modular TypeScript project, `.env` configuration,
and code that follows SOLID, DRY, and KISS. I also asked AI to carry these standards
forward when suggesting changes.

The following is a summary of the coding standards I supplied.

| Area | Standards |
|---|---|
| Naming | Use `camelCase` for variables and functions. Use `PascalCase` for classes. Choose meaningful names that describe what each function does. |
| Type safety | Enable strict TypeScript checks. Use `unknown` when the type is undetermined. Use interfaces or type aliases for reusable structures. Avoid unnecessary type assertions. |
| Functions | Give each function one responsibility. Keep functions small and reusable. Remove duplicate logic. |
| Classes | Encapsulate internal state. Maintain single responsibility. Avoid large classes and unnecessary inheritance. |
| Error handling | Use `try-catch` only where an error can be handled meaningfully. Never swallow exceptions. Use meaningful error messages. |
| Formatting | Use consistent indentation of two or four spaces and a consistent quote style. Use semicolons consistently. Keep lines around 100–120 characters. Use trailing commas where appropriate. |
| Code hygiene | Remove unused variables and imports. |
| Project structure | Organize code into modules and use `.env` for environment-specific settings. |

### How these standards influenced the implementation

- **SOLID:** Registration rules belong in the service. Express routes translate
  HTTP requests and responses. Playwright fixtures handle API calls, while test
  files contain assertions.
- **DRY:** Enrollment and promotion share the prerequisite check. Promotion uses
  the same FIFO selection logic wherever a waiting student is selected.
- **KISS:** The implementation uses in-memory maps for one offering. Insertion
  order supplies FIFO behavior. The code uses two-space indentation, single
  quotes, and semicolons.
- **Type safety and encapsulation:** The service accepts `unknown` at student ID
  validation boundaries and narrows it before use. Internal registration maps
  are private, and state inspection returns copies.1

### Review and modfied the code :

  ```ts
// courseRegistration.fixture.ts (AI suggestion)
for (let attempt = 0; attempt < 50; attempt += 1) {
  const state = await (await courseRegistrationApi.getOffering()).json();
  if (state.enrollments.length === 0) break;
  await courseRegistrationApi.drop(state.enrollments[0].studentId);
}
await use(courseRegistrationApi);
```

### What I changed
I did not put the reset in the fixture. I made each test remove the students it
enrolled, as the last step of the test:

```ts
// courseRegistrationApi.spec.ts (my version)
const cleanup = await courseRegistrationApi.drop(queuedStudentId);
expect(cleanup.status()).toBe(200);
expect(await cleanup.json()).toEqual({
  status: 'dropped',
  promotedStudentId: null,
});
```

### Why I changed it
- The cleanup is visible in each test, so a reader sees which state the test leaves behind.
- It also checks the drop response, so the cleanup is itself an assertion.
- The fixture stays simple, with no hidden loop that runs before every test.
- Tradeoff: every new API test must remember to clean up, or later tests can fail.

### Also rejected
A `/reset` endpoint for tests. It would add production API surface only for testing.

### How I verified it
- `npm test` gave 22 passed, 0 failed (before the change: 21 passed, 1 failed).
- `npx playwright test tests/playwright/apitest --repeat-each=3` also passed, which
  shows the tests no longer depend on running order.
- The same suite passes in GitHub Actions.