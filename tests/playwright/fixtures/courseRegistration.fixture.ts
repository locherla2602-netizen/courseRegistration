import { test as base } from '@playwright/test';
import type { APIResponse } from '@playwright/test';

interface CourseRegistrationApi {
  getHealth(): Promise<APIResponse>;
  getOffering(): Promise<APIResponse>;
  enroll(studentId: string): Promise<APIResponse>;
  drop(studentId: string): Promise<APIResponse>;
}

interface CourseRegistrationFixtures {
  courseRegistrationApi: CourseRegistrationApi;
}

export const test = base.extend<CourseRegistrationFixtures>({
  courseRegistrationApi: async ({ request }, use) => {
    const offeringPath = '/api/course-offering';
    const enrollmentPath = `${offeringPath}/enrollments`;

    const courseRegistrationApi: CourseRegistrationApi = {
      getHealth: () => request.get('/health'),
      getOffering: () => request.get(offeringPath),
      enroll: (studentId) =>
        request.post(`${enrollmentPath}/${encodeURIComponent(studentId)}`),
      drop: (studentId) =>
        request.delete(`${enrollmentPath}/${encodeURIComponent(studentId)}`),
    };

    await use(courseRegistrationApi);
  },
});

export { expect } from '@playwright/test';