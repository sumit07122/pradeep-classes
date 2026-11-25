import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Archive,
  ArrowRightLeft,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  Edit2,
  Eye,
  FileDown,
  FileSpreadsheet,
  FileText,
  Filter,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Upload,
  UserCheck,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { fetchBatches, fetchCourses } from '../../erp/academicService';
import {
  archiveStudent,
  exportStudentsCsv,
  fetchStudents,
  generateAdmissionNumber,
  parseStudentsCsv,
  restoreStudent,
  saveStudent,
  transferStudentBatch,
  updateStudentStatus,
} from '../../erp/studentService';
import type { Batch, Course, Student, StudentStatus } from '../../erp/types';

export default function StudentManagement() {
  const { activeInstitute, hasPermission } = useAuth();

  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Status Filter Tabs
  const [statusTab, setStatusTab] = useState<'all' | 'active' | 'inactive' | 'transferred' | 'completed' | 'withdrawn' | 'archived'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [batchFilter, setBatchFilter] = useState('all');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 12;

  // Modals state
  const [admissionModalOpen, setAdmissionModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [detailsStudent, setDetailsStudent] = useState<Student | null>(null);
  const [transferStudent, setTransferStudent] = useState<Student | null>(null);
  const [statusModalStudent, setStatusModalStudent] = useState<Student | null>(null);
  const [archiveModalStudent, setArchiveModalStudent] = useState<Student | null>(null);
  const [archiveReason, setArchiveReason] = useState('');
  const [idCardStudent, setIdCardStudent] = useState<Student | null>(null);
  const [printFormStudent, setPrintFormStudent] = useState<Student | null>(null);
  const [bulkImportOpen, setBulkImportOpen] = useState(false);
  const [bulkImportCsv, setBulkImportCsv] = useState('');
  const [bulkImportPreview, setBulkImportPreview] = useState<Array<Partial<Student>>>([]);
  const [submittingModal, setSubmittingModal] = useState(false);
  const [generatingAdmNum, setGeneratingAdmNum] = useState(false);

  // Admission Form State
  const [formData, setFormData] = useState({
    admissionNumber: '',
    rollNumber: '',
    fullName: '',
    gender: 'male' as 'male' | 'female' | 'other',
    dob: '',
    phone: '',
    email: '',
    bloodGroup: '',
    guardianName: '',
    guardianPhone: '',
    guardianRelation: 'Father',
    address: '',
    courseId: '',
    batchId: '',
    admissionDate: new Date().toISOString().split('T')[0],
    emergencyContact: '',
    photoURL: '',
    feePlanId: '',
    discountAmount: 0,
    assignedTeacherName: '',
  });

  const [transferTargetBatchId, setTransferTargetBatchId] = useState('');
  const [newStatus, setNewStatus] = useState<StudentStatus>('active');

  const canManageStudents = hasPermission('students:manage');

  const loadData = async () => {
    if (!activeInstitute?.id) return;
    setLoading(true);
    setError(null);
    try {
      const [stu, crs, btc] = await Promise.all([
        fetchStudents(activeInstitute.id),
        fetchCourses(activeInstitute.id),
        fetchBatches(activeInstitute.id),
      ]);
      setStudents(stu);
      setCourses(crs);
      setBatches(btc);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to fetch student data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [activeInstitute?.id]);

  const showToast = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(null), 4000);
  };

  // Status Metrics
  const metrics = useMemo(() => {
    const total = students.filter((s) => !s.archived).length;
    const active = students.filter((s) => s.status === 'active' && !s.archived).length;
    const inactive = students.filter((s) => s.status === 'inactive' && !s.archived).length;
    const transferred = students.filter((s) => s.status === 'transferred' && !s.archived).length;
    const completed = students.filter((s) => (s.status === 'completed' || s.status === 'graduated') && !s.archived).length;
    const withdrawn = students.filter((s) => (s.status === 'withdrawn' || s.status === 'dropped') && !s.archived).length;
    const archived = students.filter((s) => s.archived).length;
    return { total, active, inactive, transferred, completed, withdrawn, archived };
  }, [students]);

  // Filtered Students
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      // Tab filter
      if (statusTab === 'archived') {
        if (!s.archived) return false;
      } else {
        if (s.archived) return false;
        if (statusTab === 'active' && s.status !== 'active') return false;
        if (statusTab === 'inactive' && s.status !== 'inactive') return false;
        if (statusTab === 'transferred' && s.status !== 'transferred') return false;
        if (statusTab === 'completed' && s.status !== 'completed' && s.status !== 'graduated') return false;
        if (statusTab === 'withdrawn' && s.status !== 'withdrawn' && s.status !== 'dropped') return false;
      }

      // Dropdown filters
      if (courseFilter !== 'all' && s.courseId !== courseFilter) return false;
      if (batchFilter !== 'all' && s.batchId !== batchFilter) return false;

      // Text search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = s.fullName.toLowerCase().includes(q);
        const matchesAdm = s.admissionNumber.toLowerCase().includes(q);
        const matchesPhone = s.phone.includes(q);
        const matchesGuardian = s.guardianName.toLowerCase().includes(q);
        return matchesName || matchesAdm || matchesPhone || matchesGuardian;
      }

      return true;
    });
  }, [students, statusTab, courseFilter, batchFilter, searchQuery]);

  // Pagination slice
  const paginatedStudents = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredStudents.slice(start, start + pageSize);
  }, [filteredStudents, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredStudents.length / pageSize) || 1;

  // Auto-generate Admission Number
  const handleAutoGenerateAdmissionNumber = async () => {
    if (!activeInstitute?.id) return;
    setGeneratingAdmNum(true);
    try {
      const generated = await generateAdmissionNumber(activeInstitute.id);
      setFormData((prev) => ({ ...prev, admissionNumber: generated }));
    } catch {
      const fallback = `PC-${new Date().getFullYear()}-${String(students.length + 1).padStart(4, '0')}`;
      setFormData((prev) => ({ ...prev, admissionNumber: fallback }));
    } finally {
      setGeneratingAdmNum(false);
    }
  };

  // Open Admission Modal
  const openAdmissionModal = (student?: Student) => {
    if (student) {
      setEditingStudent(student);
      setFormData({
        admissionNumber: student.admissionNumber,
        rollNumber: student.rollNumber || '',
        fullName: student.fullName,
        gender: student.gender,
        dob: student.dob || '',
        phone: student.phone,
        email: student.email || '',
        bloodGroup: student.bloodGroup || '',
        guardianName: student.guardianName,
        guardianPhone: student.guardianPhone,
        guardianRelation: student.guardianRelation,
        address: student.address || '',
        courseId: student.courseId,
        batchId: student.batchId,
        admissionDate: student.admissionDate || new Date().toISOString().split('T')[0],
        emergencyContact: student.emergencyContact || '',
        photoURL: student.photoURL || '',
        feePlanId: student.feePlanId || '',
        discountAmount: student.discountAmount || 0,
        assignedTeacherName: student.assignedTeacherName || '',
      });
    } else {
      setEditingStudent(null);
      const defaultAdmNum = `PC-${new Date().getFullYear()}-${String(students.length + 1).padStart(4, '0')}`;
      setFormData({
        admissionNumber: defaultAdmNum,
        rollNumber: '',
        fullName: '',
        gender: 'male',
        dob: '',
        phone: '',
        email: '',
        bloodGroup: '',
        guardianName: '',
        guardianPhone: '',
        guardianRelation: 'Father',
        address: '',
        courseId: courses[0]?.id || '',
        batchId: batches[0]?.id || '',
        admissionDate: new Date().toISOString().split('T')[0],
        emergencyContact: '',
        photoURL: '',
        feePlanId: '',
        discountAmount: 0,
        assignedTeacherName: '',
      });
    }
    setAdmissionModalOpen(true);
  };

  // Save Student (Create / Update)
  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeInstitute?.id || !canManageStudents) return;
    setSubmittingModal(true);
    try {
      const selectedCourse = courses.find((c) => c.id === formData.courseId);
      const selectedBatch = batches.find((b) => b.id === formData.batchId);

      await saveStudent(activeInstitute.id, {
        id: editingStudent?.id,
        admissionNumber: formData.admissionNumber.trim().toUpperCase(),
        rollNumber: formData.rollNumber.trim() || undefined,
        fullName: formData.fullName.trim(),
        gender: formData.gender,
        dob: formData.dob || undefined,
        phone: formData.phone.trim(),
        email: formData.email.trim() || undefined,
        bloodGroup: formData.bloodGroup.trim() || undefined,
        guardianName: formData.guardianName.trim(),
        guardianPhone: formData.guardianPhone.trim(),
        guardianRelation: formData.guardianRelation.trim(),
        address: formData.address.trim() || undefined,
        courseId: formData.courseId,
        courseName: selectedCourse?.name || 'Assigned Course',
        batchId: formData.batchId,
        batchName: selectedBatch?.name || 'Assigned Batch',
        academicSessionId: activeInstitute.academicSession || '2026-2027',
        admissionDate: formData.admissionDate,
        emergencyContact: formData.emergencyContact.trim() || undefined,
        photoURL: formData.photoURL.trim() || undefined,
        feePlanId: formData.feePlanId || undefined,
        discountAmount: formData.discountAmount ? Number(formData.discountAmount) : undefined,
        assignedTeacherName: formData.assignedTeacherName.trim() || undefined,
        status: editingStudent?.status || 'active',
      });

      setAdmissionModalOpen(false);
      showToast(editingStudent ? 'Student details updated successfully.' : 'New student admitted successfully.');
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save student.');
    } finally {
      setSubmittingModal(false);
    }
  };

  // Batch Transfer
  const handleTransferBatch = async () => {
    if (!transferStudent || !transferTargetBatchId || !canManageStudents) return;
    setSubmittingModal(true);
    try {
      const targetBatch = batches.find((b) => b.id === transferTargetBatchId);
      await transferStudentBatch(
        transferStudent.id,
        transferTargetBatchId,
        targetBatch?.name || 'Transferred Batch'
      );
      setTransferStudent(null);
      showToast(`Student successfully transferred to ${targetBatch?.name}.`);
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Batch transfer failed.');
    } finally {
      setSubmittingModal(false);
    }
  };

  // Update Status
  const handleUpdateStatus = async () => {
    if (!statusModalStudent || !canManageStudents) return;
    setSubmittingModal(true);
    try {
      await updateStudentStatus(statusModalStudent.id, newStatus);
      setStatusModalStudent(null);
      showToast(`Student status updated to ${newStatus}.`);
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setSubmittingModal(false);
    }
  };

  // Archive Student
  const handleArchiveConfirm = async () => {
    if (!archiveModalStudent || !canManageStudents) return;
    setSubmittingModal(true);
    try {
      await archiveStudent(archiveModalStudent.id, archiveReason);
      setArchiveModalStudent(null);
      setArchiveReason('');
      showToast(`Student record for ${archiveModalStudent.fullName} archived.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to archive student.');
    } finally {
      setSubmittingModal(false);
    }
  };

  // Restore Student
  const handleRestore = async (student: Student) => {
    if (!canManageStudents) return;
    try {
      await restoreStudent(student.id);
      showToast(`Student record for ${student.fullName} restored to Active.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to restore student.');
    }
  };

  // Export CSV
  const handleExportCsv = () => {
    const csvData = exportStudentsCsv(filteredStudents);
    const blob = new Blob([csvData], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `students_${statusTab}_${new Date().toISOString().substring(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Parse CSV Preview
  const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target?.result as string;
      setBulkImportCsv(content);
      const parsed = parseStudentsCsv(content);
      setBulkImportPreview(parsed);
    };
    reader.readAsText(file);
  };

  // Bulk Admit
  const handleBulkAdmit = async () => {
    if (!activeInstitute?.id || bulkImportPreview.length === 0) return;
    setSubmittingModal(true);
    try {
      let admittedCount = 0;
      for (const st of bulkImportPreview) {
        if (!st.fullName) continue;
        const matchedCourse = courses.find((c) => c.name.toLowerCase() === (st.courseName || '').toLowerCase()) || courses[0];
        const matchedBatch = batches.find((b) => b.name.toLowerCase() === (st.batchName || '').toLowerCase()) || batches[0];
        const admNum = st.admissionNumber || `PC-${new Date().getFullYear()}-${String(students.length + admittedCount + 1).padStart(4, '0')}`;

        await saveStudent(activeInstitute.id, {
          admissionNumber: admNum,
          fullName: st.fullName,
          phone: st.phone || '',
          gender: st.gender || 'other',
          guardianName: st.guardianName || 'Guardian',
          guardianPhone: st.guardianPhone || '',
          guardianRelation: 'Parent',
          courseId: matchedCourse?.id || '',
          courseName: matchedCourse?.name || 'Standard Course',
          batchId: matchedBatch?.id || '',
          batchName: matchedBatch?.name || 'General Batch',
          academicSessionId: activeInstitute.academicSession || '2026-2027',
          admissionDate: new Date().toISOString().split('T')[0],
          status: 'active',
        });
        admittedCount++;
      }

      setBulkImportOpen(false);
      setBulkImportCsv('');
      setBulkImportPreview([]);
      showToast(`Bulk admission complete: ${admittedCount} students registered.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bulk import failed.');
    } finally {
      setSubmittingModal(false);
    }
  };

  const getStatusBadge = (status: StudentStatus, archived?: boolean) => {
    if (archived) {
      return 'bg-slate-100 text-slate-700 border-slate-300';
    }
    switch (status) {
      case 'active':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'inactive':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'transferred':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'completed':
      case 'graduated':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'withdrawn':
      case 'dropped':
      case 'suspended':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Student Management</h1>
          <p className="text-sm text-slate-500 mt-1">
            Enrollment admissions, batch transfers, student ID generation, and academic directories for {activeInstitute?.name || 'Institute'}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
          >
            <FileDown className="w-4 h-4 text-slate-500" />
            <span>Export CSV</span>
          </button>

          {canManageStudents && (
            <>
              <button
                type="button"
                onClick={() => setBulkImportOpen(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4 text-slate-500" />
                <span>Bulk Import</span>
              </button>

              <button
                type="button"
                onClick={() => openAdmissionModal()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-brand-primary hover:bg-brand-primary/90 text-white text-sm font-medium rounded-lg transition-colors shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>New Admission</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="text-sm font-semibold text-rose-800">Operation Error</h4>
            <p className="text-sm text-rose-700 mt-0.5">{error}</p>
          </div>
          <button onClick={() => setError(null)} className="text-rose-500 hover:text-rose-700 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {successMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <p className="text-sm font-medium text-emerald-800">{successMessage}</p>
          </div>
          <button onClick={() => setSuccessMessage(null)} className="text-emerald-500 hover:text-emerald-700 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Status KPI Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        <button
          type="button"
          onClick={() => { setStatusTab('all'); setCurrentPage(1); }}
          className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
            statusTab === 'all'
              ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <div className="text-[11px] font-semibold opacity-80 uppercase">All Students</div>
          <div className="text-xl font-bold mt-1">{metrics.total}</div>
        </button>

        <button
          type="button"
          onClick={() => { setStatusTab('active'); setCurrentPage(1); }}
          className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
            statusTab === 'active'
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <div className="text-[11px] font-semibold text-emerald-700 opacity-90 uppercase">Active</div>
          <div className="text-xl font-bold mt-1">{metrics.active}</div>
        </button>

        <button
          type="button"
          onClick={() => { setStatusTab('inactive'); setCurrentPage(1); }}
          className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
            statusTab === 'inactive'
              ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <div className="text-[11px] font-semibold text-amber-700 opacity-90 uppercase">Inactive</div>
          <div className="text-xl font-bold mt-1">{metrics.inactive}</div>
        </button>

        <button
          type="button"
          onClick={() => { setStatusTab('transferred'); setCurrentPage(1); }}
          className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
            statusTab === 'transferred'
              ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <div className="text-[11px] font-semibold text-purple-700 opacity-90 uppercase">Transferred</div>
          <div className="text-xl font-bold mt-1">{metrics.transferred}</div>
        </button>

        <button
          type="button"
          onClick={() => { setStatusTab('completed'); setCurrentPage(1); }}
          className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
            statusTab === 'completed'
              ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <div className="text-[11px] font-semibold text-blue-700 opacity-90 uppercase">Completed</div>
          <div className="text-xl font-bold mt-1">{metrics.completed}</div>
        </button>

        <button
          type="button"
          onClick={() => { setStatusTab('withdrawn'); setCurrentPage(1); }}
          className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
            statusTab === 'withdrawn'
              ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <div className="text-[11px] font-semibold text-rose-700 opacity-90 uppercase">Withdrawn</div>
          <div className="text-xl font-bold mt-1">{metrics.withdrawn}</div>
        </button>

        <button
          type="button"
          onClick={() => { setStatusTab('archived'); setCurrentPage(1); }}
          className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
            statusTab === 'archived'
              ? 'bg-slate-700 text-white border-slate-700 shadow-xs'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <div className="text-[11px] font-semibold text-slate-500 opacity-90 uppercase">Archived</div>
          <div className="text-xl font-bold mt-1">{metrics.archived}</div>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search by student name, adm no, phone..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
            <Filter className="w-3.5 h-3.5" />
            <span>Filter:</span>
          </div>

          <select
            value={courseFilter}
            onChange={(e) => {
              setCourseFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-none"
          >
            <option value="all">All Courses</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          <select
            value={batchFilter}
            onChange={(e) => {
              setBatchFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-none"
          >
            <option value="all">All Batches</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Students Directory Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
                <th className="px-5 py-3.5">Student Details</th>
                <th className="px-5 py-3.5">Admission No</th>
                <th className="px-5 py-3.5">Course & Batch</th>
                <th className="px-5 py-3.5">Guardian Contact</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-400" />
                    <span>Loading student records...</span>
                  </td>
                </tr>
              ) : paginatedStudents.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500">
                    <Users className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                    <div className="font-medium text-slate-700">No students found matching current filters.</div>
                    <p className="text-xs text-slate-400 mt-1">Try clearing your search query or admit a new student.</p>
                  </td>
                </tr>
              ) : (
                paginatedStudents.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center shrink-0 border border-slate-200 text-xs">
                          {student.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-medium text-slate-900">{student.fullName}</div>
                          <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                            <span className="capitalize">{student.gender}</span>
                            <span>•</span>
                            <span>{student.phone}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="font-mono text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md">
                        {student.admissionNumber}
                      </span>
                      {student.rollNumber && (
                        <div className="text-[11px] text-slate-400 mt-1">Roll: {student.rollNumber}</div>
                      )}
                    </td>

                    <td className="px-5 py-4">
                      <div className="text-slate-900 font-medium">{student.courseName}</div>
                      <div className="text-xs text-brand-primary font-medium">{student.batchName}</div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="text-slate-900 font-medium">{student.guardianName}</div>
                      <div className="text-xs text-slate-500">{student.guardianPhone} ({student.guardianRelation})</div>
                    </td>

                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${getStatusBadge(student.status, student.archived)}`}>
                        {student.archived ? 'Archived' : student.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {/* Profile Details */}
                        <button
                          type="button"
                          onClick={() => setDetailsStudent(student)}
                          title="View Profile Details"
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>

                        {/* ID Card */}
                        <button
                          type="button"
                          onClick={() => setIdCardStudent(student)}
                          title="Print Student ID Card"
                          className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <CreditCard className="w-4 h-4" />
                        </button>

                        {/* Admission Form Print */}
                        <button
                          type="button"
                          onClick={() => setPrintFormStudent(student)}
                          title="Print Admission Voucher"
                          className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                        </button>

                        {canManageStudents && !student.archived && (
                          <>
                            {/* Edit */}
                            <button
                              type="button"
                              onClick={() => openAdmissionModal(student)}
                              title="Edit Student Info"
                              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>

                            {/* Batch Transfer */}
                            <button
                              type="button"
                              onClick={() => {
                                setTransferStudent(student);
                                setTransferTargetBatchId(batches.find((b) => b.id !== student.batchId)?.id || '');
                              }}
                              title="Transfer Batch"
                              className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <ArrowRightLeft className="w-4 h-4" />
                            </button>

                            {/* Status Change */}
                            <button
                              type="button"
                              onClick={() => {
                                setStatusModalStudent(student);
                                setNewStatus(student.status);
                              }}
                              title="Change Status"
                              className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <UserMinus className="w-4 h-4" />
                            </button>

                            {/* Archive */}
                            <button
                              type="button"
                              onClick={() => setArchiveModalStudent(student)}
                              title="Archive Record"
                              className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            >
                              <Archive className="w-4 h-4" />
                            </button>
                          </>
                        )}

                        {canManageStudents && student.archived && (
                          <button
                            type="button"
                            onClick={() => handleRestore(student)}
                            title="Restore Archived Student"
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {!loading && filteredStudents.length > pageSize && (
          <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
            <div>
              Showing {(currentPage - 1) * pageSize + 1} to{' '}
              {Math.min(currentPage * pageSize, filteredStudents.length)} of {filteredStudents.length} students
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => p - 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <span className="font-semibold text-slate-700">
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL 1: Admission Form (Create / Edit) */}
      {admissionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {editingStudent ? 'Edit Student Profile' : 'New Student Admission'}
                </h3>
                <p className="text-xs text-slate-500">Institute Academic Session {activeInstitute?.academicSession || '2026-2027'}</p>
              </div>
              <button onClick={() => setAdmissionModalOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="p-6 space-y-5">
              {/* Personal Info */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-brand-primary mb-3">1. Personal Information</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rahul Sharma"
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:ring-2 focus:ring-brand-primary/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Gender *</label>
                    <select
                      value={formData.gender}
                      onChange={(e) => setFormData({ ...formData, gender: e.target.value as any })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:ring-2 focus:ring-brand-primary/20"
                    >
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth</label>
                    <input
                      type="date"
                      value={formData.dob}
                      onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Blood Group</label>
                    <select
                      value={formData.bloodGroup}
                      onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                    >
                      <option value="">Select blood group...</option>
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="O+">O+</option>
                      <option value="O-">O-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number *</label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 9876543210"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Email (Optional)</label>
                    <input
                      type="email"
                      placeholder="student@example.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                    />
                  </div>
                </div>
              </div>

              {/* Academic Enrollment */}
              <div className="pt-4 border-t border-slate-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-brand-primary mb-3">2. Academic & Enrollment Details</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Admission Number *</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        required
                        value={formData.admissionNumber}
                        onChange={(e) => setFormData({ ...formData, admissionNumber: e.target.value })}
                        className="w-full px-3 py-2 text-sm font-mono rounded-lg border border-slate-300"
                      />
                      <button
                        type="button"
                        onClick={handleAutoGenerateAdmissionNumber}
                        disabled={generatingAdmNum}
                        title="Auto-Generate Sequence"
                        className="px-2.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        <Sparkles className={`w-4 h-4 ${generatingAdmNum ? 'animate-spin' : ''}`} />
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Roll Number (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. 101"
                      value={formData.rollNumber}
                      onChange={(e) => setFormData({ ...formData, rollNumber: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Enrolled Course *</label>
                    <select
                      required
                      value={formData.courseId}
                      onChange={(e) => setFormData({ ...formData, courseId: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                    >
                      <option value="">Select course...</option>
                      {courses.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Allocated Batch *</label>
                    <select
                      required
                      value={formData.batchId}
                      onChange={(e) => setFormData({ ...formData, batchId: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                    >
                      <option value="">Select batch...</option>
                      {batches.map((b) => (
                        <option key={b.id} value={b.id}>{b.name} ({b.courseName || b.code})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Admission Date</label>
                    <input
                      type="date"
                      value={formData.admissionDate}
                      onChange={(e) => setFormData({ ...formData, admissionDate: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Scholarship / Fee Discount (₹)</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={formData.discountAmount}
                      onChange={(e) => setFormData({ ...formData, discountAmount: Number(e.target.value) })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                    />
                  </div>
                </div>
              </div>

              {/* Guardian Info */}
              <div className="pt-4 border-t border-slate-100">
                <h4 className="text-xs font-bold uppercase tracking-wider text-brand-primary mb-3">3. Parent / Guardian Contact</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Guardian Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Suresh Sharma"
                      value={formData.guardianName}
                      onChange={(e) => setFormData({ ...formData, guardianName: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Guardian Phone *</label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 9876543210"
                      value={formData.guardianPhone}
                      onChange={(e) => setFormData({ ...formData, guardianPhone: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Relationship</label>
                    <select
                      value={formData.guardianRelation}
                      onChange={(e) => setFormData({ ...formData, guardianRelation: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                    >
                      <option value="Father">Father</option>
                      <option value="Mother">Mother</option>
                      <option value="Guardian">Guardian</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Emergency Contact</label>
                    <input
                      type="tel"
                      placeholder="Secondary emergency phone"
                      value={formData.emergencyContact}
                      onChange={(e) => setFormData({ ...formData, emergencyContact: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Residential Address</label>
                    <textarea
                      rows={2}
                      placeholder="Street, City, Postal Code"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setAdmissionModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingModal}
                  className="px-5 py-2 text-xs font-semibold text-white bg-brand-primary hover:bg-brand-primary/90 rounded-lg shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {submittingModal ? 'Saving...' : editingStudent ? 'Update Student' : 'Admit Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Student ID Card */}
      {idCardStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-sm w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-sm">Student Identity Card</h3>
              <button onClick={() => setIdCardStudent(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* ID Card Box */}
            <div id="printable-id-card" className="border-2 border-slate-800 rounded-2xl p-5 bg-gradient-to-b from-blue-900 to-indigo-950 text-white shadow-md relative overflow-hidden">
              <div className="text-center pb-3 border-b border-white/20">
                <h4 className="font-bold text-sm tracking-wider uppercase">{activeInstitute?.name || 'PRADEEP CLASSES'}</h4>
                <p className="text-[10px] text-blue-200">Excellence in Coaching & Guidance</p>
              </div>

              <div className="flex items-center gap-4 my-4">
                <div className="w-16 h-20 bg-white/10 rounded-lg border border-white/30 flex items-center justify-center shrink-0 text-xl font-bold">
                  {idCardStudent.fullName.charAt(0)}
                </div>
                <div className="space-y-1 text-xs">
                  <div className="font-bold text-sm text-white">{idCardStudent.fullName}</div>
                  <div className="text-blue-200 font-mono text-[11px]">ADM: {idCardStudent.admissionNumber}</div>
                  <div className="text-blue-100">{idCardStudent.courseName}</div>
                  <div className="text-amber-300 font-semibold text-[11px]">{idCardStudent.batchName}</div>
                </div>
              </div>

              <div className="text-[10px] space-y-0.5 border-t border-white/20 pt-2 text-blue-200">
                <div>Emergency Contact: <strong className="text-white">{idCardStudent.guardianPhone}</strong></div>
                <div>Blood Group: <strong className="text-white">{idCardStudent.bloodGroup || 'N/A'}</strong></div>
              </div>

              {/* Barcode styling placeholder */}
              <div className="mt-3 bg-white p-1.5 rounded flex justify-center">
                <div className="font-mono text-[9px] tracking-widest text-slate-900 font-bold">
                  ||||| | |||| || |||||| | || {idCardStudent.admissionNumber}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIdCardStudent(null)}
                className="px-3.5 py-1.5 border border-slate-300 text-xs font-semibold rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-1.5 bg-brand-primary text-white text-xs font-semibold rounded-lg hover:bg-brand-primary/90 flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print ID</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Printable Admission Form */}
      {printFormStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-2xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">Admission Application Record</h3>
              <button onClick={() => setPrintFormStudent(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Printable Sheet */}
            <div className="border border-slate-300 p-6 rounded-xl space-y-5 bg-white text-slate-900">
              <div className="text-center border-b pb-3">
                <h2 className="text-xl font-bold uppercase tracking-wide text-slate-900">{activeInstitute?.name || 'PRADEEP CLASSES'}</h2>
                <p className="text-xs text-slate-500">Official Student Admission Slip & Registration Voucher</p>
                <div className="mt-2 text-xs font-mono font-semibold bg-slate-100 inline-block px-3 py-1 rounded">
                  Admission No: {printFormStudent.admissionNumber}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-slate-400 block font-medium">Student Full Name:</span>
                  <span className="font-bold text-sm text-slate-800">{printFormStudent.fullName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Gender / DOB:</span>
                  <span className="font-semibold text-slate-800">{printFormStudent.gender} / {printFormStudent.dob || 'Not specified'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Contact Phone:</span>
                  <span className="font-semibold text-slate-800">{printFormStudent.phone}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Enrolled Course:</span>
                  <span className="font-semibold text-slate-800">{printFormStudent.courseName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Allocated Batch:</span>
                  <span className="font-semibold text-slate-800">{printFormStudent.batchName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Admission Date:</span>
                  <span className="font-semibold text-slate-800">{printFormStudent.admissionDate}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Parent / Guardian:</span>
                  <span className="font-semibold text-slate-800">{printFormStudent.guardianName} ({printFormStudent.guardianRelation})</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Guardian Phone:</span>
                  <span className="font-semibold text-slate-800">{printFormStudent.guardianPhone}</span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 rounded-lg text-xs text-slate-600 leading-relaxed border border-slate-100">
                <strong>Declaration:</strong> I hereby declare that the details provided above are true to the best of my knowledge. I agree to abide by the disciplinary rules and academic schedule established by the institute.
              </div>

              <div className="grid grid-cols-2 gap-8 pt-8 text-center text-xs">
                <div className="border-t border-slate-300 pt-2 font-medium text-slate-600">
                  Parent / Guardian Signature
                </div>
                <div className="border-t border-slate-300 pt-2 font-medium text-slate-600">
                  Authorized Institute Signatory
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPrintFormStudent(null)}
                className="px-3.5 py-1.5 border border-slate-300 text-xs font-semibold rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-1.5 bg-brand-primary text-white text-xs font-semibold rounded-lg hover:bg-brand-primary/90 flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Form</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Bulk CSV Import */}
      {bulkImportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">Bulk Student Import (CSV)</h3>
              <button onClick={() => setBulkImportOpen(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Upload a CSV file containing columns: <code>Admission Number, Full Name, Phone, Course, Batch, Guardian Name, Guardian Phone</code>.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Select CSV File</label>
              <input
                type="file"
                accept=".csv"
                onChange={handleCsvFileChange}
                className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200"
              />
            </div>

            {bulkImportPreview.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-emerald-700">
                  Detected {bulkImportPreview.length} student rows for enrollment:
                </div>
                <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-lg text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-[11px] text-slate-500">
                      <tr>
                        <th className="p-2">Name</th>
                        <th className="p-2">Phone</th>
                        <th className="p-2">Course</th>
                        <th className="p-2">Guardian</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {bulkImportPreview.slice(0, 10).map((p, idx) => (
                        <tr key={idx}>
                          <td className="p-2 font-medium text-slate-800">{p.fullName}</td>
                          <td className="p-2 text-slate-600">{p.phone}</td>
                          <td className="p-2 text-slate-600">{p.courseName}</td>
                          <td className="p-2 text-slate-600">{p.guardianName}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {bulkImportPreview.length > 10 && (
                    <div className="p-2 text-center text-[10px] text-slate-400 bg-slate-50">
                      + {bulkImportPreview.length - 10} more rows
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBulkImportOpen(false)}
                className="px-3.5 py-1.5 border border-slate-300 text-xs font-semibold rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleBulkAdmit}
                disabled={submittingModal || bulkImportPreview.length === 0}
                className="px-4 py-1.5 bg-brand-primary text-white text-xs font-semibold rounded-lg hover:bg-brand-primary/90 disabled:opacity-50 cursor-pointer"
              >
                {submittingModal ? 'Importing...' : `Import & Admit (${bulkImportPreview.length})`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: Archive Confirm */}
      {archiveModalStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <Archive className="w-6 h-6 shrink-0" />
              <h3 className="font-bold text-slate-900 text-base">Archive Student Record</h3>
            </div>

            <p className="text-xs text-slate-600">
              Are you sure you want to archive <strong>{archiveModalStudent.fullName}</strong>? The student will be moved to the Archived tab and marked inactive.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Reason for Archiving</label>
              <input
                type="text"
                placeholder="e.g. Relocated to another city / Course completed"
                value={archiveReason}
                onChange={(e) => setArchiveReason(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setArchiveModalStudent(null)}
                className="px-3.5 py-1.5 border border-slate-300 text-xs font-semibold rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleArchiveConfirm}
                disabled={submittingModal}
                className="px-4 py-1.5 bg-rose-600 text-white text-xs font-semibold rounded-lg hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
              >
                {submittingModal ? 'Archiving...' : 'Archive Student'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: Batch Transfer */}
      {transferStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Transfer Batch Allocation</h3>
              <button onClick={() => setTransferStudent(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Transfer <strong className="text-slate-900">{transferStudent.fullName}</strong> from current batch{' '}
              <strong className="text-brand-primary">{transferStudent.batchName}</strong> to another batch:
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Destination Batch *</label>
              <select
                value={transferTargetBatchId}
                onChange={(e) => setTransferTargetBatchId(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              >
                <option value="">Select destination batch...</option>
                {batches
                  .filter((b) => b.id !== transferStudent.batchId)
                  .map((b) => (
                    <option key={b.id} value={b.id}>{b.name} ({b.courseName || b.code})</option>
                  ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTransferStudent(null)}
                className="px-3.5 py-1.5 border border-slate-300 text-xs font-semibold rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleTransferBatch}
                disabled={submittingModal || !transferTargetBatchId}
                className="px-4 py-1.5 bg-purple-600 text-white text-xs font-semibold rounded-lg hover:bg-purple-700 disabled:opacity-50 cursor-pointer"
              >
                {submittingModal ? 'Transferring...' : 'Confirm Transfer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 7: Status Change */}
      {statusModalStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Update Enrollment Status</h3>
              <button onClick={() => setStatusModalStudent(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Select updated status for <strong className="text-slate-900">{statusModalStudent.fullName}</strong>:
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value as StudentStatus)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
              >
                <option value="active">Active (Enrolled)</option>
                <option value="inactive">Inactive</option>
                <option value="transferred">Transferred</option>
                <option value="completed">Completed (Graduated)</option>
                <option value="withdrawn">Withdrawn (Left)</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStatusModalStudent(null)}
                className="px-3.5 py-1.5 border border-slate-300 text-xs font-semibold rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleUpdateStatus}
                disabled={submittingModal}
                className="px-4 py-1.5 bg-brand-primary text-white text-xs font-semibold rounded-lg hover:bg-brand-primary/90 disabled:opacity-50 cursor-pointer"
              >
                {submittingModal ? 'Updating...' : 'Update Status'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DRAWER: Profile Details */}
      {detailsStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md h-full shadow-2xl flex flex-col justify-between overflow-y-auto p-6">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-800 font-bold flex items-center justify-center border border-slate-200 text-lg">
                    {detailsStudent.fullName.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-base">{detailsStudent.fullName}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="font-mono text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md">
                        {detailsStudent.admissionNumber}
                      </span>
                      <span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold border ${getStatusBadge(detailsStudent.status, detailsStudent.archived)}`}>
                        {detailsStudent.archived ? 'Archived' : detailsStudent.status}
                      </span>
                    </div>
                  </div>
                </div>
                <button onClick={() => setDetailsStudent(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-slate-400 block font-medium">Course Program:</span>
                  <span className="font-semibold text-slate-800 text-sm">{detailsStudent.courseName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Assigned Batch:</span>
                  <span className="font-semibold text-brand-primary text-sm">{detailsStudent.batchName}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Admission Date:</span>
                  <span className="font-semibold text-slate-800">{detailsStudent.admissionDate}</span>
                </div>
                <div>
                  <span className="text-slate-400 block font-medium">Contact Phone:</span>
                  <span className="font-semibold text-slate-800">{detailsStudent.phone}</span>
                </div>
                {detailsStudent.email && (
                  <div>
                    <span className="text-slate-400 block font-medium">Email:</span>
                    <span className="font-semibold text-slate-800">{detailsStudent.email}</span>
                  </div>
                )}
                <div>
                  <span className="text-slate-400 block font-medium">Guardian Info:</span>
                  <span className="font-semibold text-slate-800">
                    {detailsStudent.guardianName} ({detailsStudent.guardianRelation}) — {detailsStudent.guardianPhone}
                  </span>
                </div>
                {detailsStudent.address && (
                  <div>
                    <span className="text-slate-400 block font-medium">Residential Address:</span>
                    <span className="text-slate-800">{detailsStudent.address}</span>
                  </div>
                )}
                {detailsStudent.archiveReason && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-rose-800">
                    <span className="font-semibold block">Archive Note:</span>
                    <span>{detailsStudent.archiveReason}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  const st = detailsStudent;
                  setDetailsStudent(null);
                  setIdCardStudent(st);
                }}
                className="flex-1 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>ID Card</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const st = detailsStudent;
                  setDetailsStudent(null);
                  setPrintFormStudent(st);
                }}
                className="flex-1 py-2 rounded-lg bg-brand-primary text-white text-xs font-semibold hover:bg-brand-primary/90 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Form</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
