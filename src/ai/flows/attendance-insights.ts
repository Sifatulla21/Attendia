'use server';
/**
 * @fileOverview An AI agent that analyzes student attendance logs to generate insights.
 *
 * - generateAttendanceInsights - A function that analyzes attendance data and provides insights.
 * - AttendanceInsightsInput - The input type for the generateAttendanceInsights function.
 * - AttendanceInsightsOutput - The return type for the generateAttendanceInsights function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AttendanceLogEntrySchema = z.object({
  rollNumber: z.number().describe('The roll number of the student.'),
  date: z.string().describe('The date of the attendance record in YYYY-MM-DD format.'),
  status: z.enum(['present', 'absent']).describe('The attendance status for the student on the given date.'),
});

const StudentSchema = z.object({
  rollNumber: z.number().describe('The unique roll number of the student.'),
  name: z.string().optional().describe('The name of the student, if available.'),
});

const AttendanceInsightsInputSchema = z.object({
  attendanceLogs: z.array(AttendanceLogEntrySchema).describe('A list of attendance records for various students over a period.'),
  students: z.array(StudentSchema).describe('A list of all students managed by the system.'),
  fineRatePerAbsence: z.number().describe('The monetary fine amount applied for each absence.'),
  periodDescription: z.string().optional().describe('A description of the period for which insights are requested (e.g., "last month", "current semester").'),
});
export type AttendanceInsightsInput = z.infer<typeof AttendanceInsightsInputSchema>;

const StudentsWithDecliningAttendanceSchema = z.object({
  rollNumber: z.number().describe('The roll number of the student.'),
  reason: z.string().describe('An explanation for why the student is identified as having declining attendance.'),
});

const StudentsWithHighFinesSchema = z.object({
  rollNumber: z.number().describe('The roll number of the student.'),
  totalAbsences: z.number().describe('The total number of absences for this student within the analyzed period.'),
  calculatedFine: z.number().describe('The total calculated fine for this student based on absences and the fine rate.'),
});

const AttendanceInsightsOutputSchema = z.object({
  generalSummary: z.string().describe('A general summary of overall attendance trends and observations.'),
  studentsWithDecliningAttendance: z.array(StudentsWithDecliningAttendanceSchema)
    .describe('A list of students identified as having a pattern of declining attendance.'),
  studentsWithHighFines: z.array(StudentsWithHighFinesSchema)
    .describe('A list of students identified as accumulating high absence-related fines.'),
});
export type AttendanceInsightsOutput = z.infer<typeof AttendanceInsightsOutputSchema>;

export async function generateAttendanceInsights(input: AttendanceInsightsInput): Promise<AttendanceInsightsOutput> {
  return attendanceInsightsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'attendanceInsightsPrompt',
  input: {schema: AttendanceInsightsInputSchema},
  output: {schema: AttendanceInsightsOutputSchema},
  prompt: `You are an AI assistant for a student attendance manager. Your task is to analyze the provided attendance logs and student information to generate actionable insights.
Identify students with declining attendance regularity and those accumulating high absence-related fines. Provide a general summary of the attendance trends.

Here is the data:

Students:
{{{json students}}}

Attendance Logs:
{{{json attendanceLogs}}}

Fine Rate Per Absence: {{{fineRatePerAbsence}}}

Analyze the attendance logs for patterns such as:
1.  Consistent absences on specific days.
2.  Increasing frequency of absences over time.
3.  High total number of absences leading to significant fines.

For students identified with declining attendance, provide a brief reason.
For students with high fines, calculate their total absences and the total fine based on the 'fineRatePerAbsence'.

The analysis period is: {{{periodDescription}}}. If no specific period is described, assume the provided logs cover the relevant period.
`,
});

const attendanceInsightsFlow = ai.defineFlow(
  {
    name: 'attendanceInsightsFlow',
    inputSchema: AttendanceInsightsInputSchema,
    outputSchema: AttendanceInsightsOutputSchema,
  },
  async (input) => {
    const {output} = await prompt(input);
    return output!;
  }
);
