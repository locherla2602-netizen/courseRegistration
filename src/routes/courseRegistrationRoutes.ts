import { Router } from 'express';
import type { DropResult } from '../models/DropResult';
import type { EnrollmentResult } from '../models/EnrollmentResult';
import type { CourseOffering } from '../models/CourseOffering';
import type { CourseRegistrationService } from '../services/CourseRegistrationService';

const enrollmentStatusCodes: Record<EnrollmentResult, number> = {
  enrolled: 201,
  waitlisted: 202,
  'already-enrolled': 409,
  'already-waitlisted': 409,
  'ineligible': 422,
  'invalid-student-id': 400,
  'student-not-found': 404,
};

const dropStatusCodes: Record<DropResult['status'], number> = {
  dropped: 200,
  'invalid-student-id': 400,
  'not-enrolled': 404,
};

export function createCourseRegistrationRouter(
  offering: CourseOffering,
  service: CourseRegistrationService,
): Router {
  const router = Router();

  router.get('/', (_request, response) => {
    response.json({
      offeringId: offering.offeringId,
      capacity: offering.capacity,
      availableSeats: service.getAvailableSeatCount(),
      enrollments: service.getEnrollments(),
      waitlist: service.getWaitlist(),
    });
  });

  router.post('/enrollments/:studentId', (request, response) => {
    const status = service.enroll(request.params.studentId);
    response.status(enrollmentStatusCodes[status]).json({ status });
  });

  router.delete('/enrollments/:studentId', (request, response) => {
    const result = service.drop(request.params.studentId);
    response.status(dropStatusCodes[result.status]).json(result);
  });

  return router;
}