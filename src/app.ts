import express from 'express';
import { createDemoOffering, createDemoStudents } from './data/demoOffering';
import { createCourseRegistrationRouter } from './routes/courseRegistrationRoutes';
import { CourseRegistrationService } from './services/CourseRegistrationService';

const host = '127.0.0.1';
const port = Number(process.env.PORT ?? '3000');
const capacity = Number(process.env.COURSE_CAPACITY ?? '1');

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new RangeError('PORT must be an integer between 1 and 65535.');
}

const offering = createDemoOffering(capacity);
const service = new CourseRegistrationService(offering, createDemoStudents());
const app = express();
app.disable('x-powered-by');

app.get('/health', (_request, response) => {
  response.status(200).json({ status: 'ok' });
});

app.use('/api/course-offering', createCourseRegistrationRouter(offering, service));

app.listen(port, host, () => {
  console.log(`Course registration API listening at http://${host}:${port}`);
});