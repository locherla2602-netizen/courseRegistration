import { expect, test } from '@playwright/test';
import type { Student } from '../../src/models/Student';
import { CourseRegistrationService } from '../../src/services/CourseRegistrationService';

test('keeps waitlist insertion order when a student retries enrollment', () => {
  const students = new Map<string, Student>([
    ['A', { studentId: 'A', completedCourseIds: ['TS101'] }],
    ['B', { studentId: 'B', completedCourseIds: ['TS101'] }],
    ['D', { studentId: 'D', completedCourseIds: ['TS101'] }],
  ]);

  const service = new CourseRegistrationService(
    { offeringId: 'TS201-DEC', capacity: 1, prerequisiteCourseId: 'TS101' },
    students,
  );

  expect(service.enroll('A')).toBe('enrolled');
  expect(service.enroll('B')).toBe('waitlisted');
  expect(service.enroll('D')).toBe('waitlisted');
  expect(service.enroll('B')).toBe('already-waitlisted');

  expect(service.getWaitlist()).toEqual([
    { offeringId: 'TS201-DEC', studentId: 'B' },
    { offeringId: 'TS201-DEC', studentId: 'D' },
  ]);
  expect(service.getEnrollments()).toEqual([
    { offeringId: 'TS201-DEC', studentId: 'A' },
  ]);
  expect(service.getAvailableSeatCount()).toBe(0);
});

