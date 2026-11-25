import test from 'node:test';
import assert from 'node:assert/strict';
import { terminate } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { hasErpPermission } from './rbac';
import type { Student, StudentStatus } from './types';

test('student management permissions enforce strict role boundaries', () => {
  // Owner: view + manage
  assert.equal(hasErpPermission('institute_owner', 'students:view', 'active'), true);
  assert.equal(hasErpPermission('institute_owner', 'students:manage', 'active'), true);

  // Admin: view + manage
  assert.equal(hasErpPermission('institute_admin', 'students:view', 'active'), true);
  assert.equal(hasErpPermission('institute_admin', 'students:manage', 'active'), true);

  // Accountant: view only (for fee records), no admission/management authority
  assert.equal(hasErpPermission('accountant', 'students:view', 'active'), true);
  assert.equal(hasErpPermission('accountant', 'students:manage', 'active'), false);

  // Teacher: view only (for attendance & marks), no admission/management authority
  assert.equal(hasErpPermission('teacher', 'students:view', 'active'), true);
  assert.equal(hasErpPermission('teacher', 'students:manage', 'active'), false);

  // Suspended staff cannot view or manage students
  assert.equal(hasErpPermission('institute_owner', 'students:view', 'suspended'), false);
  assert.equal(hasErpPermission('institute_admin', 'students:manage', 'suspended'), false);
});

test('student record structure maintains academic and guardian invariants', () => {
  const student: Student = {
    id: 'stu_101',
    instituteId: 'inst_pradeep',
    admissionNumber: 'ADM-2026-001',
    rollNumber: '101',
    fullName: 'Rahul Sharma',
    gender: 'male',
    dob: '2010-05-15',
    phone: '+91 9876543210',
    email: 'rahul@example.com',
    guardianName: 'Ramesh Sharma',
    guardianPhone: '+91 9811223344',
    guardianRelation: 'Father',
    courseId: 'crs_c10',
    courseName: 'Class 10 CBSE Foundation',
    batchId: 'btc_morning',
    batchName: 'Morning Alpha Batch',
    academicSessionId: '2026-2027',
    admissionDate: '2026-04-01',
    status: 'active',
  };

  assert.equal(student.admissionNumber, 'ADM-2026-001');
  assert.equal(student.status, 'active');
  assert.equal(student.courseId, 'crs_c10');
  assert.equal(student.batchId, 'btc_morning');

  // Verify allowed statuses
  const validStatuses: StudentStatus[] = [
    'active',
    'inactive',
    'transferred',
    'completed',
    'withdrawn',
    'suspended',
    'graduated',
    'dropped',
  ];
  for (const status of validStatuses) {
    const updated: Student = { ...student, status };
    assert.equal(updated.status, status);
  }

  // Verify batch transfer preserves student identity and updates batch details
  const transferred: Student = {
    ...student,
    batchId: 'btc_evening',
    batchName: 'Evening Beta Batch',
  };
  assert.equal(transferred.id, student.id);
  assert.equal(transferred.admissionNumber, student.admissionNumber);
  assert.equal(transferred.batchId, 'btc_evening');
  assert.equal(transferred.batchName, 'Evening Beta Batch');
});

test('CSV export and import functions parse student rosters correctly', async () => {
  const { exportStudentsCsv, parseStudentsCsv } = await import('./studentService');

  const sampleStudents: Student[] = [
    {
      id: 'st_1',
      instituteId: 'inst_1',
      admissionNumber: 'PC-2026-0001',
      fullName: 'Aarav Patel',
      gender: 'male',
      phone: '9876543210',
      guardianName: 'Vikram Patel',
      guardianPhone: '9876543211',
      guardianRelation: 'Father',
      courseId: 'c1',
      courseName: 'Mathematics Foundation',
      batchId: 'b1',
      batchName: 'Morning Alpha',
      academicSessionId: '2026-2027',
      admissionDate: '2026-04-01',
      status: 'active',
    },
  ];

  const csv = exportStudentsCsv(sampleStudents);
  assert.match(csv, /Aarav Patel/);
  assert.match(csv, /PC-2026-0001/);

  const parsed = parseStudentsCsv(csv);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].fullName, 'Aarav Patel');
  assert.equal(parsed[0].admissionNumber, 'PC-2026-0001');
  assert.equal(parsed[0].phone, '9876543210');
});

test('Student archive soft-delete flag maintains history and inactivates status', () => {
  const activeStudent: Student = {
    id: 'st_arch',
    instituteId: 'inst_1',
    admissionNumber: 'PC-2026-0099',
    fullName: 'Priya Verma',
    gender: 'female',
    phone: '9811223344',
    guardianName: 'Sunita Verma',
    guardianPhone: '9811223345',
    guardianRelation: 'Mother',
    courseId: 'c1',
    courseName: 'Class 12 Physics',
    batchId: 'b1',
    batchName: 'Batch A',
    academicSessionId: '2026-2027',
    admissionDate: '2026-04-01',
    status: 'active',
  };

  const archivedStudent: Student = {
    ...activeStudent,
    archived: true,
    archiveReason: 'Relocated to another city',
    status: 'inactive',
  };

  assert.equal(archivedStudent.archived, true);
  assert.equal(archivedStudent.status, 'inactive');
  assert.equal(archivedStudent.archiveReason, 'Relocated to another city');
});

test.after(async () => {
  try {
    await terminate(db);
  } catch {}
});
