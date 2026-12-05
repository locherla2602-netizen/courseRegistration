import { singleSeatScenario } from '../data/courseRegistration.data';
import { expect, test } from '../fixtures/courseRegistration.fixture';

test(
  'enrolls A, queues B, and promotes B when A drops',
  { tag: [ '@api'] },
  async ({ courseRegistrationApi }) => {
    const { offeringId, firstStudentId, waitingStudentId, ineligibleStudentId } =
      singleSeatScenario;

    const enrollA = await courseRegistrationApi.enroll(firstStudentId);
    expect(enrollA.status(), 'First enrollment for A').toBe(201);
    expect(await enrollA.json()).toEqual({ status: 'enrolled' });

    const duplicateA = await courseRegistrationApi.enroll(firstStudentId);
    expect(duplicateA.status(), 'Duplicate enrollment for A').toBe(409);
    expect(await duplicateA.json()).toEqual({ status: 'already-enrolled' });

    const enrollC = await courseRegistrationApi.enroll(ineligibleStudentId);
    expect(enrollC.status(), 'Ineligible C requests enrollment').toBe(422);
    expect(await enrollC.json()).toEqual({ status: 'ineligible' });

    const queueB = await courseRegistrationApi.enroll(waitingStudentId);
    expect(queueB.status(), 'First waitlist request for B').toBe(202);
    expect(await queueB.json()).toEqual({ status: 'waitlisted' });

    const duplicateB = await courseRegistrationApi.enroll(waitingStudentId);
    expect(duplicateB.status(), 'Duplicate waitlist request before A drops').toBe(409);
    expect(await duplicateB.json()).toEqual({ status: 'already-waitlisted' });

    const dropA = await courseRegistrationApi.drop(firstStudentId);
    expect(dropA.status(), 'Drop A and promote B').toBe(200);
    expect(await dropA.json()).toEqual({
      status: 'dropped',
      promotedStudentId: waitingStudentId,
    });

    const state = await courseRegistrationApi.getOffering();
    expect(state.status()).toBe(200);
    expect(await state.json()).toMatchObject({
      offeringId,
      capacity: 1,
      availableSeats: 0,
      enrollments: [{ offeringId, studentId: waitingStudentId }],
      waitlist: [],
    });

    const cleanup = await courseRegistrationApi.drop(waitingStudentId);
    expect(cleanup.status()).toBe(200);
    expect(await cleanup.json()).toEqual({
      status: 'dropped',
      promotedStudentId: null,
    });
  },
);


test(
  'competing enrollments respect capacity and promote the waiting student',
  { tag: ['@P0', '@api'] },
  async ({ courseRegistrationApi }) => {
    const { offeringId, firstStudentId, waitingStudentId, ineligibleStudentId } =
      singleSeatScenario;

    const initialState = await courseRegistrationApi.getOffering();
    expect(initialState.status()).toBe(200);
    expect(await initialState.json()).toMatchObject({
      capacity: 1,
      availableSeats: 1,
      enrollments: [],
      waitlist: [],
    });

    const [firstResponse, secondResponse] = await Promise.all([
      courseRegistrationApi.enroll(firstStudentId),
      courseRegistrationApi.enroll(waitingStudentId),
    ]);

    const firstStatus = firstResponse.status();
    const secondStatus = secondResponse.status();
    expect([firstStatus, secondStatus].sort()).toEqual([201, 202]);

    const firstWon = firstStatus === 201;
    const enrolledStudentId = firstWon ? firstStudentId : waitingStudentId;
    const queuedStudentId = firstWon ? waitingStudentId : firstStudentId;

    expect(await firstResponse.json()).toEqual({
      status: firstWon ? 'enrolled' : 'waitlisted',
    });
    expect(await secondResponse.json()).toEqual({
      status: firstWon ? 'waitlisted' : 'enrolled',
    });

    const fullState = await courseRegistrationApi.getOffering();
    expect(fullState.status()).toBe(200);
    expect(await fullState.json()).toMatchObject({
      offeringId,
      availableSeats: 0,
      enrollments: [{ offeringId, studentId: enrolledStudentId }],
      waitlist: [{ offeringId, studentId: queuedStudentId }],
    });

    const duplicateEnrollment = await courseRegistrationApi.enroll(enrolledStudentId);
    expect(duplicateEnrollment.status()).toBe(409);
    expect(await duplicateEnrollment.json()).toEqual({ status: 'already-enrolled' });

    const duplicateWaitlist = await courseRegistrationApi.enroll(queuedStudentId);
    expect(duplicateWaitlist.status()).toBe(409);
    expect(await duplicateWaitlist.json()).toEqual({ status: 'already-waitlisted' });

    const ineligible = await courseRegistrationApi.enroll(ineligibleStudentId);
    expect(ineligible.status()).toBe(422);
    expect(await ineligible.json()).toEqual({ status: 'ineligible' });

    const drop = await courseRegistrationApi.drop(enrolledStudentId);
    expect(drop.status()).toBe(200);
    expect(await drop.json()).toEqual({
      status: 'dropped',
      promotedStudentId: queuedStudentId,
    });

    const finalState = await courseRegistrationApi.getOffering();
    expect(finalState.status()).toBe(200);
    expect(await finalState.json()).toMatchObject({
      availableSeats: 0,
      enrollments: [{ offeringId, studentId: queuedStudentId }],
      waitlist: [],
    });

    const cleanup = await courseRegistrationApi.drop(queuedStudentId);
    expect(cleanup.status()).toBe(200);
    expect(await cleanup.json()).toEqual({
      status: 'dropped',
      promotedStudentId: null,
    });
  },
);
