import { expect, test } from '../fixtures/courseRegistration.fixture';

const unknownStudentId = 'unknown-student';
const invalidStudentId = ' ';

test(
  'rejects enrollment for an unknown student',
  { tag: [ '@api'] },
  async ({ courseRegistrationApi }) => {
    const response = await courseRegistrationApi.enroll('unknown-student');

    expect(response.status()).toBe(404);
    expect(await response.json()).toEqual({ status: 'student-not-found' });
  },
);

test(
  'rejects enrollment when the student ID contains only whitespace',
  { tag: [ '@api'] },
  async ({ courseRegistrationApi }) => {
    const response = await courseRegistrationApi.enroll(invalidStudentId);

    expect(response.status()).toBe(400);
    expect(await response.json()).toEqual({ status: 'invalid-student-id' });
  },
);

test(
  'returns not-enrolled when dropping a student with no enrollment',
  { tag: ['@P1', '@api'] },
  async ({ courseRegistrationApi }) => {
    const response = await courseRegistrationApi.drop(unknownStudentId);

    expect(response.status()).toBe(404);
    expect(await response.json()).toEqual({ status: 'not-enrolled' });
  },
);

test(
  'rejects a drop when the student ID contains only whitespace',
  { tag: ['@P1', '@api'] },
  async ({ courseRegistrationApi }) => {
    const response = await courseRegistrationApi.drop(invalidStudentId);

    expect(response.status()).toBe(400);
    expect(await response.json()).toEqual({ status: 'invalid-student-id' });
  },
);