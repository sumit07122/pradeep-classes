import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { DEMO_STUDENTS } from './demoData';
import type { Student, StudentStatus } from './types';

export interface StudentFilter {
  batchId?: string;
  courseId?: string;
  status?: StudentStatus;
  search?: string;
}

/**
 * Fetch students for an institute with client-side filtering support.
 */
export async function fetchStudents(
  instituteId: string,
  filter?: StudentFilter
): Promise<Student[]> {
  const isDemo =
    typeof window !== 'undefined' && Boolean(sessionStorage.getItem('pc_erp_demo_role'));

  if (!instituteId) {
    return isDemo ? DEMO_STUDENTS : [];
  }

  let results: Student[] = [];

  try {
    const q = query(collection(db, 'students'), where('instituteId', '==', instituteId));
    const snapshot = await getDocs(q);

    if (!snapshot.empty) {
      results = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          instituteId: String(data.instituteId || instituteId),
          admissionNumber: String(data.admissionNumber || ''),
          rollNumber: typeof data.rollNumber === 'string' ? data.rollNumber : undefined,
          fullName: String(data.fullName || ''),
          gender: (data.gender as 'male' | 'female' | 'other') || 'other',
          dob: typeof data.dob === 'string' ? data.dob : undefined,
          phone: String(data.phone || ''),
          email: typeof data.email === 'string' ? data.email : undefined,
          bloodGroup: typeof data.bloodGroup === 'string' ? data.bloodGroup : undefined,
          guardianName: String(data.guardianName || ''),
          guardianPhone: String(data.guardianPhone || ''),
          guardianRelation: String(data.guardianRelation || 'Guardian'),
          address: typeof data.address === 'string' ? data.address : undefined,
          courseId: String(data.courseId || ''),
          courseName: String(data.courseName || ''),
          batchId: String(data.batchId || ''),
          batchName: String(data.batchName || ''),
          academicSessionId: String(data.academicSessionId || ''),
          admissionDate: String(data.admissionDate || ''),
          status: (data.status as StudentStatus) || 'active',
          photoURL: typeof data.photoURL === 'string' ? data.photoURL : undefined,
          emergencyContact: typeof data.emergencyContact === 'string' ? data.emergencyContact : undefined,
          feePlanId: typeof data.feePlanId === 'string' ? data.feePlanId : undefined,
          discountAmount: typeof data.discountAmount === 'number' ? data.discountAmount : undefined,
          assignedTeacherId: typeof data.assignedTeacherId === 'string' ? data.assignedTeacherId : undefined,
          assignedTeacherName: typeof data.assignedTeacherName === 'string' ? data.assignedTeacherName : undefined,
          archived: Boolean(data.archived),
          archiveReason: typeof data.archiveReason === 'string' ? data.archiveReason : undefined,
          documents: Array.isArray(data.documents) ? data.documents : undefined,
          batchHistory: Array.isArray(data.batchHistory) ? data.batchHistory : undefined,
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        };
      });
    }
  } catch (err) {
    if (isDemo) {
      results = [...DEMO_STUDENTS];
    } else {
      throw err;
    }
  }

  if (results.length === 0 && isDemo) {
    results = [...DEMO_STUDENTS];
  }

  if (filter?.status) {
    results = results.filter((s) => s.status === filter.status);
  }

  if (filter?.courseId) {
    results = results.filter((s) => s.courseId === filter.courseId);
  }

  if (filter?.batchId) {
    results = results.filter((s) => s.batchId === filter.batchId);
  }

  if (filter?.search) {
    const term = filter.search.toLowerCase().trim();
    results = results.filter(
      (s) =>
        s.fullName.toLowerCase().includes(term) ||
        s.admissionNumber.toLowerCase().includes(term) ||
        (s.rollNumber && s.rollNumber.toLowerCase().includes(term)) ||
        s.phone.includes(term) ||
        s.guardianName.toLowerCase().includes(term) ||
        s.guardianPhone.includes(term)
    );
  }

  return results;
}

/**
 * Fetch a single student by ID
 */
export async function fetchStudentById(studentId: string): Promise<Student | null> {
  if (!studentId) return null;
  const snap = await getDoc(doc(db, 'students', studentId));
  if (!snap.exists()) return null;
  const data = snap.data();
  return {
    id: snap.id,
    instituteId: String(data.instituteId || ''),
    admissionNumber: String(data.admissionNumber || ''),
    rollNumber: typeof data.rollNumber === 'string' ? data.rollNumber : undefined,
    fullName: String(data.fullName || ''),
    gender: (data.gender as 'male' | 'female' | 'other') || 'other',
    dob: typeof data.dob === 'string' ? data.dob : undefined,
    phone: String(data.phone || ''),
    email: typeof data.email === 'string' ? data.email : undefined,
    bloodGroup: typeof data.bloodGroup === 'string' ? data.bloodGroup : undefined,
    guardianName: String(data.guardianName || ''),
    guardianPhone: String(data.guardianPhone || ''),
    guardianRelation: String(data.guardianRelation || 'Guardian'),
    address: typeof data.address === 'string' ? data.address : undefined,
    courseId: String(data.courseId || ''),
    courseName: String(data.courseName || ''),
    batchId: String(data.batchId || ''),
    batchName: String(data.batchName || ''),
    academicSessionId: String(data.academicSessionId || ''),
    admissionDate: String(data.admissionDate || ''),
    status: (data.status as StudentStatus) || 'active',
    photoURL: typeof data.photoURL === 'string' ? data.photoURL : undefined,
    emergencyContact: typeof data.emergencyContact === 'string' ? data.emergencyContact : undefined,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

/**
 * Create or update a student record
 */
export async function saveStudent(
  instituteId: string,
  student: Omit<Student, 'id' | 'instituteId'> & { id?: string }
): Promise<string> {
  const now = new Date();
  if (student.id) {
    const ref = doc(db, 'students', student.id);
    await updateDoc(ref, {
      ...student,
      updatedAt: now,
    });
    return student.id;
  } else {
    const ref = await addDoc(collection(db, 'students'), {
      ...student,
      instituteId,
      status: student.status || 'active',
      createdAt: now,
      updatedAt: now,
    });
    return ref.id;
  }
}

/**
 * Transfer student to another batch
 */
export async function transferStudentBatch(
  studentId: string,
  newBatchId: string,
  newBatchName: string
): Promise<void> {
  const ref = doc(db, 'students', studentId);
  await updateDoc(ref, {
    batchId: newBatchId,
    batchName: newBatchName,
    updatedAt: new Date(),
  });
}

/**
 * Update student status (active, suspended, graduated, dropped)
 */
export async function updateStudentStatus(
  studentId: string,
  status: StudentStatus
): Promise<void> {
  const ref = doc(db, 'students', studentId);
  await updateDoc(ref, {
    status,
    updatedAt: new Date(),
  });
}

/**
 * Generate a unique sequential/year-based admission number (e.g. PC-2026-0042)
 */
export async function generateAdmissionNumber(instituteId: string): Promise<string> {
  const currentYear = new Date().getFullYear();
  try {
    const q = query(collection(db, 'students'), where('instituteId', '==', instituteId));
    const snap = await getDocs(q);
    const count = snap.size + 1;
    const padded = String(count).padStart(4, '0');
    return `PC-${currentYear}-${padded}`;
  } catch {
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    return `PC-${currentYear}-${randomSuffix}`;
  }
}

/**
 * Archive a student (soft delete)
 */
export async function archiveStudent(studentId: string, reason?: string): Promise<void> {
  const ref = doc(db, 'students', studentId);
  await updateDoc(ref, {
    archived: true,
    archiveReason: reason || 'Archived by administrator',
    status: 'inactive',
    updatedAt: new Date(),
  });
}

/**
 * Restore an archived student
 */
export async function restoreStudent(studentId: string): Promise<void> {
  const ref = doc(db, 'students', studentId);
  await updateDoc(ref, {
    archived: false,
    archiveReason: null,
    status: 'active',
    updatedAt: new Date(),
  });
}

/**
 * Export students array to standard CSV
 */
export function exportStudentsCsv(students: Student[]): string {
  const headers = [
    'Admission Number',
    'Roll Number',
    'Full Name',
    'Gender',
    'Phone',
    'Email',
    'Course',
    'Batch',
    'Status',
    'Admission Date',
    'Guardian Name',
    'Guardian Phone',
    'Blood Group',
  ];

  const rows = students.map((s) => [
    `"${(s.admissionNumber || '').replace(/"/g, '""')}"`,
    `"${(s.rollNumber || '').replace(/"/g, '""')}"`,
    `"${(s.fullName || '').replace(/"/g, '""')}"`,
    `"${s.gender || 'other'}"`,
    `"${(s.phone || '').replace(/"/g, '""')}"`,
    `"${(s.email || '').replace(/"/g, '""')}"`,
    `"${(s.courseName || '').replace(/"/g, '""')}"`,
    `"${(s.batchName || '').replace(/"/g, '""')}"`,
    `"${s.status || 'active'}"`,
    `"${(s.admissionDate || '').replace(/"/g, '""')}"`,
    `"${(s.guardianName || '').replace(/"/g, '""')}"`,
    `"${(s.guardianPhone || '').replace(/"/g, '""')}"`,
    `"${(s.bloodGroup || '').replace(/"/g, '""')}"`,
  ]);

  return [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');
}

/**
 * Parse uploaded CSV content for bulk student enrollment
 */
export function parseStudentsCsv(csvText: string): Array<Partial<Student>> {
  const lines = csvText.trim().split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length <= 1) return [];

  const headers = lines[0].split(',').map((h) => h.replace(/^["']|["']$/g, '').trim().toLowerCase());
  const parsed: Array<Partial<Student>> = [];

  for (let i = 1; i < lines.length; i++) {
    const values: string[] = [];
    const re = /(?:,|\n|^)("(?:(?:"")*[^"]*)*"|[^",\n]*|(?:\n|$))/g;
    let match: RegExpExecArray | null;
    while ((match = re.exec(lines[i])) !== null) {
      if (match.index === re.lastIndex) re.lastIndex++;
      let val = match[1] || '';
      if (val.startsWith('"') && val.endsWith('"')) {
        val = val.substring(1, val.length - 1).replace(/""/g, '"');
      }
      values.push(val.trim());
    }

    if (values.length >= 2) {
      const studentObj: Partial<Student> = {
        fullName: values[headers.indexOf('full name')] || values[2] || 'New Student',
        admissionNumber: values[headers.indexOf('admission number')] || values[0] || '',
        phone: values[headers.indexOf('phone')] || values[4] || '',
        gender: (values[headers.indexOf('gender')] as any) || 'other',
        courseName: values[headers.indexOf('course')] || values[6] || '',
        batchName: values[headers.indexOf('batch')] || values[7] || '',
        guardianName: values[headers.indexOf('guardian name')] || values[10] || '',
        guardianPhone: values[headers.indexOf('guardian phone')] || values[11] || '',
        status: 'active',
      };
      parsed.push(studentObj);
    }
  }

  return parsed;
}
