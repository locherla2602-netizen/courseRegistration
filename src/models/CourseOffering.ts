export interface CourseOffering {
  readonly offeringId: string;
  readonly capacity: number;
  readonly prerequisiteCourseId: string;
}