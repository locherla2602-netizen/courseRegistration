import { expect, test } from '@playwright/test';
import type { CourseOffering } from '../../src/models/CourseOffering';
import type { Student } from '../../src/models/Student';
import { CourseRegistrationService } from '../../src/services/CourseRegistrationService';

function createService(): CourseRegistrationService {
  const offering: CourseOffering = {
    offeringId: 'TS201-DEC',
    capacity: 1,
    prerequisiteCourseId: 'TS101',
  };

  const students = new Map<string, Student>([
    ['A', { studentId: 'A', completedCourseIds: ['TS101'] }],
    ['B', { studentId: 'B', completedCourseIds: ['TS101'] }],
    ['C', { studentId: 'C', completedCourseIds: ['JS101'] }],
  ]);

  return new CourseRegistrationService(offering, students);
}

test('enrolls a known student when a seat is available', () => {
  const service = createService();

  expect(service.enroll('A')).toBe('enrolled');
  expect(service.getEnrollments()).toEqual([
    { offeringId: 'TS201-DEC', studentId: 'A' },
  ]);
  expect(service.getAvailableSeatCount()).toBe(0);
});

test('keeps one enrollment when the same student requests enrollment again', () => {
  const service = createService();
  service.enroll('A');

  expect(service.enroll('A')).toBe('already-enrolled');
  expect(service.getEnrollments()).toHaveLength(1);
  expect(service.getAvailableSeatCount()).toBe(0);
});

test('preserves enrollment when another student requests a full offering', () => {
  const service = createService();
  service.enroll('A');

  expect(service.enroll('B')).toBe('waitlisted');
  expect(service.getEnrollments()).toEqual([
    { offeringId: 'TS201-DEC', studentId: 'A' },
  ]);
  expect(service.getWaitlist()).toEqual([
    { offeringId: 'TS201-DEC', studentId: 'B' },
  ]);
  expect(service.getAvailableSeatCount()).toBe(0);
});

test('rejects malformed and unknown student IDs without using a seat', () => {
  const service = createService();

  expect(service.enroll(null)).toBe('invalid-student-id');
  expect(service.enroll(' A')).toBe('invalid-student-id');
  expect(service.enroll('missing')).toBe('student-not-found');
  expect(service.getEnrollments()).toEqual([]);
  expect(service.getAvailableSeatCount()).toBe(1);
});


test('rejects a student missing the prerequisite when a seat is available', () => {
  const service = createService();

  expect(service.enroll('C')).toBe('ineligible');
  expect(service.getEnrollments()).toEqual([]);
  expect(service.getAvailableSeatCount()).toBe(1);
});

test('checks the prerequisite before capacity when the offering is full', () => {
  const service = createService();
  expect(service.enroll('A')).toBe('enrolled');
  const enrollmentsBefore = service.getEnrollments();

  expect(service.enroll('C')).toBe('ineligible');
  expect(service.getEnrollments()).toEqual(enrollmentsBefore);
  expect(service.getAvailableSeatCount()).toBe(0);
});