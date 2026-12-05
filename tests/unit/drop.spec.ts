import { expect, test } from '@playwright/test';
import type { Student } from '../../src/models/Student';
import { CourseRegistrationService } from '../../src/services/CourseRegistrationService';

function createService(capacity = 1) {
  const students = new Map<string, Student>([
    ['A', { studentId: 'A', completedCourseIds: ['TS101'] }],
    ['B', { studentId: 'B', completedCourseIds: ['TS101'] }],
    ['C', { studentId: 'C', completedCourseIds: ['TS101'] }],
    ['D', { studentId: 'D', completedCourseIds: ['TS101'] }],
  ]);

  const service = new CourseRegistrationService(
    { offeringId: 'TS201-DEC', capacity, prerequisiteCourseId: 'TS101' },
    students,
  );

  return { service, students };
}

test('promotes eligible students in FIFO order on successive drops', () => {
  const { service } = createService();

  service.enroll('A');
  service.enroll('B');
  service.enroll('C');

  expect(service.drop('A')).toEqual({ status: 'dropped', promotedStudentId: 'B' });
  expect(service.drop('B')).toEqual({ status: 'dropped', promotedStudentId: 'C' });
  expect(service.getEnrollments()).toEqual([
    { offeringId: 'TS201-DEC', studentId: 'C' },
  ]);
  expect(service.getWaitlist()).toEqual([]);
  expect(service.getAvailableSeatCount()).toBe(0);
});

test('skips an ineligible student and retains their original queue position', () => {
  const { service, students } = createService();

  for (const studentId of ['A', 'B', 'C', 'D']) {
    service.enroll(studentId);
  }

  students.set('B', { studentId: 'B', completedCourseIds: [] });

  expect(service.drop('A')).toEqual({ status: 'dropped', promotedStudentId: 'C' });
  expect(service.getWaitlist().map((entry) => entry.studentId)).toEqual(['B', 'D']);

  students.set('B', { studentId: 'B', completedCourseIds: ['TS101'] });

  expect(service.drop('C')).toEqual({ status: 'dropped', promotedStudentId: 'B' });
  expect(service.getWaitlist().map((entry) => entry.studentId)).toEqual(['D']);
});

test('preserves state on invalid, waitlisted, and repeated drop requests', () => {
  const { service } = createService();
  service.enroll('A');
  service.enroll('B');
  expect(service.drop('A')).toEqual({ status: 'dropped', promotedStudentId: 'B' });
  service.enroll('C');

  const enrollmentsBefore = service.getEnrollments();
  const waitlistBefore = service.getWaitlist();

  expect(service.drop(null)).toEqual({ status: 'invalid-student-id' });
  expect(service.drop('C')).toEqual({ status: 'not-enrolled' });
  expect(service.drop('A')).toEqual({ status: 'not-enrolled' });
  expect(service.getEnrollments()).toEqual(enrollmentsBefore);
  expect(service.getWaitlist()).toEqual(waitlistBefore);
  expect(service.getAvailableSeatCount()).toBe(0);
});

test('gives a waiting student priority after eligibility returns during a vacancy', () => {
  const { service, students } = createService();
  service.enroll('A');
  service.enroll('B');
  students.set('B', { studentId: 'B', completedCourseIds: [] });

  expect(service.drop('A')).toEqual({ status: 'dropped', promotedStudentId: null });
  expect(service.getAvailableSeatCount()).toBe(1);

  students.set('B', { studentId: 'B', completedCourseIds: ['TS101'] });

  expect(service.enroll('C')).toBe('waitlisted');
  expect(service.getEnrollments().map((entry) => entry.studentId)).toEqual(['B']);
  expect(service.getWaitlist().map((entry) => entry.studentId)).toEqual(['C']);
  expect(service.getAvailableSeatCount()).toBe(0);
});

test('rejects an offering with zero capacity',
  { tag: ['@P1', '@unit'] },
  () => {
    expect(() => createService(0)).toThrow(RangeError);
  },
);


test(
  'retains the queue when no waiting student is eligible',
  { tag: ['@P1', '@unit'] },
  () => {
    const { service, students } = createService();

    expect(service.enroll('A')).toBe('enrolled');
    expect(service.enroll('B')).toBe('waitlisted');
    expect(service.enroll('C')).toBe('waitlisted');

    students.set('B', { studentId: 'B', completedCourseIds: [] });
    students.set('C', { studentId: 'C', completedCourseIds: [] });

    expect(service.drop('A')).toEqual({
      status: 'dropped',
      promotedStudentId: null,
    });

    expect(service.getAvailableSeatCount()).toBe(1);
    expect(service.getEnrollments()).toEqual([]);
    expect(service.getWaitlist().map((entry) => entry.studentId)).toEqual(['B', 'C']);
  },
);


test(
  'allows an eligible student to re-enroll after dropping',
  { tag: [ '@unit'] },
  () => {    const { service } = createService();

    expect(service.enroll('A')).toBe('enrolled');

    expect(service.drop('A')).toEqual({
      status: 'dropped',
      promotedStudentId: null,
    });
    expect(service.getEnrollments()).toEqual([]);
    expect(service.getAvailableSeatCount()).toBe(1);

    expect(service.enroll('A')).toBe('enrolled');
    expect(service.getEnrollments()).toEqual([
      { offeringId: 'TS201-DEC', studentId: 'A' },
    ]);
    expect(service.getWaitlist()).toEqual([]);
    expect(service.getAvailableSeatCount()).toBe(0);
  },
);

test(
  'TC_007 TC_024 | respects capacity two and promotes one student per drop',
  { tag: ['@P0', '@unit'] },
  () => {
    const { service } = createService(2);

    expect(service.enroll('A')).toBe('enrolled');
    expect(service.enroll('B')).toBe('enrolled');
    expect(service.enroll('C')).toBe('waitlisted');
    expect(service.enroll('D')).toBe('waitlisted');

    expect(service.getAvailableSeatCount()).toBe(0);
    expect(service.getEnrollments().map((entry) => entry.studentId)).toEqual(['A', 'B']);
    expect(service.getWaitlist().map((entry) => entry.studentId)).toEqual(['C', 'D']);

    expect(service.drop('A')).toEqual({ status: 'dropped', promotedStudentId: 'C' });
    expect(service.getEnrollments()).toHaveLength(2);
    expect(service.getWaitlist().map((entry) => entry.studentId)).toEqual(['D']);

    expect(service.drop('B')).toEqual({ status: 'dropped', promotedStudentId: 'D' });
    expect(service.getEnrollments().map((entry) => entry.studentId)).toEqual(['C', 'D']);
    expect(service.getWaitlist()).toEqual([]);
    expect(service.getAvailableSeatCount()).toBe(0);
  },
);