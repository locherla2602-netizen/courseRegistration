export type EnrollmentResult =
  | 'enrolled'
  | 'already-enrolled'
  | 'waitlisted'
  | 'already-waitlisted'
  | 'invalid-student-id'
  | 'student-not-found'
  | 'ineligible';