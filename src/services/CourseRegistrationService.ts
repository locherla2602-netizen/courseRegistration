import type { CourseOffering } from '../models/CourseOffering';
import type { Enrollment } from '../models/Enrollment';
import type { EnrollmentResult } from '../models/EnrollmentResult';
import type { Student } from '../models/Student';
import type { WaitlistEntry } from '../models/WaitlistEntry';

export class CourseRegistrationService {
  private readonly offering: CourseOffering;
  private readonly enrollments = new Map<string, Enrollment>();
  private readonly waitlist = new Map<string, WaitlistEntry>();

  constructor(
    offering: CourseOffering,
    private readonly students: ReadonlyMap<string, Student>,
  ) {
    if (!Number.isSafeInteger(offering.capacity) || offering.capacity < 1) {
      throw new RangeError('Course offering capacity must be a positive safe integer.');
    }

    this.offering = { ...offering };
  }

  enroll(studentId: unknown): EnrollmentResult {
     if (!this.isValidStudentId(studentId)) return 'invalid-student-id';
     if (this.enrollments.has(studentId)) return 'already-enrolled';
     if (this.waitlist.has(studentId)) return 'already-waitlisted';

    const student = this.students.get(studentId);
    if (student === undefined) return 'student-not-found';
    if (!this.hasCompletedPrerequisite(student)) return 'ineligible';
    //if (this.getAvailableSeatCount() === 0) return 'course-full';

    const entry = {
    offeringId: this.offering.offeringId,
    studentId,
  };
   if (this.getAvailableSeatCount() === 0) {
    this.waitlist.set(studentId, entry);
    return 'waitlisted';
  }

    this.enrollments.set(studentId, entry);

    return 'enrolled';
  }

  getAvailableSeatCount(): number {
    return this.offering.capacity - this.enrollments.size;
  }

  getWaitlist(): readonly WaitlistEntry[] {
  return Array.from(this.waitlist.values(), (entry) => ({ ...entry }));
}

  getEnrollments(): readonly Enrollment[] {
    return Array.from(this.enrollments.values(), (enrollment) => ({ ...enrollment }));
  }

  private isValidStudentId(value: unknown): value is string {
    return typeof value === 'string' && value.length > 0 && value === value.trim();
  }

  private hasCompletedPrerequisite(student: Student): boolean {
    return student.completedCourseIds.includes(this.offering.prerequisiteCourseId);
  }
}