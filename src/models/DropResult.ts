export type DropResult =
  | { status: 'dropped'; promotedStudentId: string | null }
  | { status: 'invalid-student-id' }
  | { status: 'not-enrolled' };