import type { CourseOffering } from '../models/CourseOffering';
import type { Student } from '../models/Student';

export function createDemoOffering(capacity: number): CourseOffering {
  return {
    offeringId: 'TS201-DEC',
    capacity,
    prerequisiteCourseId: 'TS101',
  };
}

export function createDemoStudents(): ReadonlyMap<string, Student> {
  return new Map<string, Student>([
    ['A', { studentId: 'A', completedCourseIds: ['TS101'] }],
    ['B', { studentId: 'B', completedCourseIds: ['TS101'] }],
    ['C', { studentId: 'C', completedCourseIds: ['JS101'] }],
    ['D', { studentId: 'D', completedCourseIds: ['JS101'] }],
  ]);
}