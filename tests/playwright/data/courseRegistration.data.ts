interface CourseRegistrationScenario {
  readonly offeringId: string;
  readonly firstStudentId: string;
  readonly waitingStudentId: string;
  readonly ineligibleStudentId: string;
}

export const singleSeatScenario: CourseRegistrationScenario = {
  offeringId: 'TS201-DEC',
  firstStudentId: 'A',
  waitingStudentId: 'B',
  ineligibleStudentId: 'C',
};

