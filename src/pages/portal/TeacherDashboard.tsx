import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  Layers,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { fetchBatches, fetchClassrooms } from '../../erp/academicService';
import { fetchStudents } from '../../erp/studentService';
import { fetchBatchHomework, fetchBatchTimetable } from '../../erp/curriculumService';
import type { Batch, Classroom, Homework, Student, TimetableSlot } from '../../erp/types';

export default function TeacherDashboard() {
  const { user, activeInstitute, activeMembership } = useAuth();

  const [batches, setBatches] = useState<Batch[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string>('');
  const [timetable, setTimetable] = useState<TimetableSlot[]>([]);
  const [homeworkList, setHomeworkList] = useState<Homework[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const instituteId = activeInstitute?.id || '';
  const teacherUid = user?.uid || '';

  // Batches assigned to teacher (or all if owner/admin inspecting, or filtered by teacher assignment)
  const teacherBatches = useMemo(() => {
    if (!batches.length) return [];
    const assignedIds = activeMembership?.assignedBatches || [];
    if (assignedIds.length > 0) {
      return batches.filter((b) => assignedIds.includes(b.id));
    }
    // If no explicit array assigned, default to all institute batches
    return batches;
  }, [batches, activeMembership]);

  const loadInitialData = async () => {
    if (!instituteId) return;
    setLoading(true);
    setError(null);
    try {
      const [allBatches, allStudents, allClassrooms] = await Promise.all([
        fetchBatches(instituteId),
        fetchStudents(instituteId),
        fetchClassrooms(instituteId),
      ]);
      setBatches(allBatches);
      setStudents(allStudents);
      setClassrooms(allClassrooms);

      const initialBatch = allBatches[0]?.id || '';
      setSelectedBatchId(initialBatch);

      if (initialBatch) {
        const [tt, hw] = await Promise.all([
          fetchBatchTimetable(instituteId, initialBatch),
          fetchBatchHomework(instituteId, initialBatch),
        ]);
        setTimetable(tt);
        setHomeworkList(hw);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load faculty records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInitialData();
  }, [instituteId]);

  // Load batch-specific data on tab switch
  const handleSelectBatch = async (batchId: string) => {
    setSelectedBatchId(batchId);
    if (!instituteId || !batchId) return;
    try {
      const [tt, hw] = await Promise.all([
        fetchBatchTimetable(instituteId, batchId),
        fetchBatchHomework(instituteId, batchId),
      ]);
      setTimetable(tt);
      setHomeworkList(hw);
    } catch (err) {
      console.warn('Failed to load batch curriculum:', err);
    }
  };

  // Filter students belonging to teacher's selected batch
  const batchStudents = useMemo(() => {
    if (!selectedBatchId) return [];
    return students.filter((s) => s.batchId === selectedBatchId && !s.archived);
  }, [students, selectedBatchId]);

  const selectedBatchObj = useMemo(() => {
    return batches.find((b) => b.id === selectedBatchId);
  }, [batches, selectedBatchId]);

  return (
    <div className="space-y-6">
      {/* Teacher Workspace Header */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
              <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                Faculty & Classroom Console
              </span>
              <span>•</span>
              <span className="text-slate-700 font-medium">{activeInstitute?.name || 'Pradeep Classes'}</span>
              <span>•</span>
              <span>Session {activeInstitute?.academicSession || '2026-2027'}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Welcome, {activeMembership?.displayName || 'Faculty Member'}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Manage classroom attendance, conduct assessments, review batch schedules, and guide enrolled students in your assigned subjects.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/portal/attendance"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors shadow-xs"
            >
              <UserCheck className="w-4 h-4" />
              <span>Mark Attendance</span>
            </Link>
            <Link
              to="/portal/academics"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              <BookOpen className="w-4 h-4 text-slate-500" />
              <span>Homework & Exams</span>
            </Link>
          </div>
        </div>

        {/* Quick KPI Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 mt-6 border-t border-slate-100">
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <div className="text-xs font-medium text-slate-500">Assigned Batches</div>
            <div className="text-xl font-bold text-slate-900 mt-1">{teacherBatches.length}</div>
          </div>
          <div className="p-3 bg-emerald-50/50 rounded-lg border border-emerald-100">
            <div className="text-xs font-medium text-emerald-700">Enrolled Students</div>
            <div className="text-xl font-bold text-emerald-800 mt-1">{students.length}</div>
          </div>
          <div className="p-3 bg-blue-50/50 rounded-lg border border-blue-100">
            <div className="text-xs font-medium text-blue-700">Active Classrooms</div>
            <div className="text-xl font-bold text-blue-800 mt-1">{classrooms.length}</div>
          </div>
          <div className="p-3 bg-purple-50/50 rounded-lg border border-purple-100">
            <div className="text-xs font-medium text-purple-700">Active Homework Tasks</div>
            <div className="text-xl font-bold text-purple-800 mt-1">{homeworkList.length}</div>
          </div>
        </div>
      </section>

      {/* Error alert */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-rose-500 hover:text-rose-700">
            Dismiss
          </button>
        </div>
      )}

      {/* Batch Selector Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-slate-500" />
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Select Batch Roster:</span>
        </div>

        <div className="flex flex-wrap gap-2">
          {teacherBatches.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => handleSelectBatch(b.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                selectedBatchId === b.id
                  ? 'bg-brand-primary text-white shadow-xs'
                  : 'bg-slate-50 text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {b.name}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Schedule & Students Roster */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Batch Schedule & Assigned Homework (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Timetable Schedule */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-brand-primary" />
                <h3 className="font-bold text-slate-900 text-sm">Classroom Schedule — {selectedBatchObj?.name || 'Selected Batch'}</h3>
              </div>
              <span className="text-xs text-slate-500">{timetable.length} weekly slots</span>
            </div>

            {loading ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-slate-400" />
                <span>Loading schedule...</span>
              </div>
            ) : timetable.length === 0 ? (
              <div className="py-8 text-center text-slate-500 text-xs">
                <Clock className="w-6 h-6 mx-auto mb-2 text-slate-300" />
                <div className="font-medium text-slate-700">No timetable slots scheduled for this batch yet.</div>
                <p className="text-slate-400 mt-1">Check Academic Management to configure weekly timetable periods.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {timetable.map((slot) => (
                  <div key={slot.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                      <span>{slot.dayOfWeek}</span>
                      <span className="font-mono text-brand-primary text-[11px] bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                        {slot.startTime} – {slot.endTime}
                      </span>
                    </div>
                    <div className="text-xs text-slate-700 font-medium">{slot.subjectName}</div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      <span>{slot.room || 'Room Assigned'}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Active Homework & Assignments */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-600" />
                <h3 className="font-bold text-slate-900 text-sm">Published Homework & Assignments</h3>
              </div>
              <Link to="/portal/academics" className="text-xs text-emerald-700 font-semibold hover:underline">
                Create Assignment →
              </Link>
            </div>

            {homeworkList.length === 0 ? (
              <div className="py-6 text-center text-slate-400 text-xs">
                No active homework published for this batch.
              </div>
            ) : (
              <div className="space-y-2">
                {homeworkList.map((hw) => (
                  <div key={hw.id} className="p-3 rounded-lg border border-slate-100 bg-slate-50 flex items-start justify-between gap-3 text-xs">
                    <div>
                      <div className="font-bold text-slate-800">{hw.title}</div>
                      <div className="text-slate-500 mt-0.5">{hw.subjectName} • Due: {hw.dueDate}</div>
                      <p className="text-slate-600 mt-1 line-clamp-2">{hw.description}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800 shrink-0">
                      Active
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Enrolled Students in Batch (1 col) */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-slate-700" />
                <h3 className="font-bold text-slate-900 text-sm">Enrolled Students</h3>
              </div>
              <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 text-slate-700 rounded-full">
                {batchStudents.length}
              </span>
            </div>

            {batchStudents.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                No active students assigned to this batch.
              </div>
            ) : (
              <div className="space-y-2 max-h-[450px] overflow-y-auto pr-1">
                {batchStudents.map((st) => (
                  <div key={st.id} className="p-2.5 rounded-lg border border-slate-100 hover:bg-slate-50 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center shrink-0 text-[11px]">
                        {st.fullName.charAt(0)}
                      </div>
                      <div>
                        <div className="font-semibold text-slate-900">{st.fullName}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{st.admissionNumber}</div>
                      </div>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 bg-emerald-50 text-emerald-700 font-semibold rounded border border-emerald-200">
                      Active
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-3 border-t border-slate-100">
              <Link
                to="/portal/attendance"
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Take Batch Attendance</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
