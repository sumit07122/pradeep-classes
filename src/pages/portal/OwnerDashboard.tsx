import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Copy,
  Edit2,
  FileDown,
  Filter,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ALL_PERMISSIONS, ROLE_DEFINITIONS, canAlterStaffRole, canRevokeStaffMembership, getRoleDefinition } from '../../erp/rbac';
import {
  createStaff,
  exportStaffCsv,
  fetchInstituteAuditLogs,
  fetchInstituteStaff,
  inviteStaff,
  revokeStaffMembership,
  revokeStaffSessions,
  setStaffStatus,
  triggerPasswordReset,
  updateStaffPermissions,
  updateStaffRole,
  type AuditLogRecord,
  type CreateStaffPayload,
  type StaffMemberRecord,
} from '../../erp/staffService';
import type { ErpPermission, ErpRole, MembershipStatus } from '../../erp/types';

export default function OwnerDashboard() {
  const { user, activeInstitute, erpRole } = useAuth();

  const [activeTab, setActiveTab] = useState<'access' | 'audit' | 'matrix'>('access');
  const [staff, setStaff] = useState<StaffMemberRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [auditLoading, setAuditLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'role' | 'date'>('name');

  // Modals state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createdInviteLink, setCreatedInviteLink] = useState<string | null>(null);
  const [detailsStaff, setDetailsStaff] = useState<StaffMemberRecord | null>(null);
  const [roleChangeStaff, setRoleChangeStaff] = useState<StaffMemberRecord | null>(null);
  const [selectedNewRole, setSelectedNewRole] = useState<ErpRole>('teacher');
  const [permissionsStaff, setPermissionsStaff] = useState<StaffMemberRecord | null>(null);
  const [selectedCustomPerms, setSelectedCustomPerms] = useState<string[]>([]);
  const [resetStaff, setResetStaff] = useState<{ staff: StaffMemberRecord; link?: string } | null>(null);
  const [revokeSessionStaff, setRevokeSessionStaff] = useState<StaffMemberRecord | null>(null);
  const [actionConfirmStaff, setActionConfirmStaff] = useState<{
    staff: StaffMemberRecord;
    action: 'suspend' | 'reactivate' | 'revoke';
  } | null>(null);

  // Form states
  const [newStaff, setNewStaff] = useState<CreateStaffPayload>({
    email: '',
    displayName: '',
    role: 'teacher',
    designation: '',
    department: '',
    phone: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const instituteId = activeInstitute?.id || '';

  const loadData = async () => {
    if (!instituteId) return;
    setLoading(true);
    setError(null);
    try {
      const records = await fetchInstituteStaff(instituteId);
      setStaff(records);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load staff records.');
    } finally {
      setLoading(false);
    }
  };

  const loadAuditLogs = async () => {
    if (!instituteId) return;
    setAuditLoading(true);
    try {
      const logs = await fetchInstituteAuditLogs(instituteId, 50);
      setAuditLogs(logs);
    } catch (err) {
      console.warn('Could not fetch audit logs:', err);
    } finally {
      setAuditLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [instituteId]);

  useEffect(() => {
    if (activeTab === 'audit') {
      loadAuditLogs();
    }
  }, [activeTab, instituteId]);

  // Derived KPI metrics
  const staffMetrics = useMemo(() => {
    const total = staff.length;
    const active = staff.filter((s) => s.status === 'active').length;
    const teachers = staff.filter((s) => s.role === 'teacher').length;
    const admins = staff.filter((s) => s.role === 'institute_admin').length;
    const accountants = staff.filter((s) => s.role === 'accountant').length;
    const suspended = staff.filter((s) => s.status === 'suspended').length;
    return { total, active, teachers, admins, accountants, suspended };
  }, [staff]);

  // Filtered & Sorted Staff List
  const filteredStaff = useMemo(() => {
    return staff
      .filter((member) => {
        const matchesSearch =
          searchQuery.trim() === '' ||
          (member.displayName && member.displayName.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (member.email && member.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (member.designation && member.designation.toLowerCase().includes(searchQuery.toLowerCase()));

        const matchesRole = roleFilter === 'all' || member.role === roleFilter;
        const matchesStatus = statusFilter === 'all' || member.status === statusFilter;

        return matchesSearch && matchesRole && matchesStatus;
      })
      .sort((a, b) => {
        if (sortBy === 'role') return a.role.localeCompare(b.role);
        if (sortBy === 'date') return (b.createdAt ? 1 : -1) - (a.createdAt ? 1 : -1);
        return a.displayName.localeCompare(b.displayName);
      });
  }, [staff, searchQuery, roleFilter, statusFilter, sortBy]);

  // Handler: Create Staff Member
  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instituteId) return;
    setSubmitting(true);
    setError(null);
    try {
      const result = await createStaff(instituteId, newStaff);
      setSuccessMessage(`Staff account for ${newStaff.displayName} successfully provisioned.`);
      if (result.inviteLink) {
        setCreatedInviteLink(result.inviteLink);
      } else {
        setCreateModalOpen(false);
      }
      setNewStaff({
        email: '',
        displayName: '',
        role: 'teacher',
        designation: '',
        department: '',
        phone: '',
      });
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to provision staff member.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handler: Role Change
  const handleRoleChangeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleChangeStaff || !instituteId) return;
    setSubmitting(true);
    setError(null);
    try {
      await updateStaffRole(instituteId, roleChangeStaff.uid, selectedNewRole);
      setSuccessMessage(`Role for ${roleChangeStaff.displayName} updated to ${selectedNewRole}.`);
      setRoleChangeStaff(null);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update staff role.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handler: Granular Permissions Update
  const handlePermissionsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!permissionsStaff || !instituteId) return;
    setSubmitting(true);
    setError(null);
    try {
      await updateStaffPermissions(instituteId, permissionsStaff.uid, selectedCustomPerms);
      setSuccessMessage(`Granular permissions updated for ${permissionsStaff.displayName}.`);
      setPermissionsStaff(null);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update custom permissions.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handler: Suspend / Reactivate / Revoke
  const handleActionConfirm = async () => {
    if (!actionConfirmStaff || !instituteId) return;
    setSubmitting(true);
    setError(null);
    const { staff: target, action } = actionConfirmStaff;
    try {
      if (action === 'suspend' || action === 'reactivate') {
        const nextStatus = action === 'suspend' ? 'suspended' : 'active';
        await setStaffStatus(instituteId, target.uid, nextStatus);
        setSuccessMessage(`Account for ${target.displayName} has been ${nextStatus}.`);
      } else if (action === 'revoke') {
        await revokeStaffMembership(instituteId, target.uid);
        setSuccessMessage(`Membership for ${target.displayName} has been permanently revoked.`);
      }
      setActionConfirmStaff(null);
      loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handler: Revoke Active Sessions
  const handleRevokeSession = async () => {
    if (!revokeSessionStaff || !instituteId) return;
    setSubmitting(true);
    setError(null);
    try {
      await revokeStaffSessions(instituteId, revokeSessionStaff.uid);
      setSuccessMessage(`Active login sessions terminated for ${revokeSessionStaff.displayName}.`);
      setRevokeSessionStaff(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to revoke sessions.');
    } finally {
      setSubmitting(false);
    }
  };

  // Handler: Trigger Password Reset
  const handleTriggerReset = async (member: StaffMemberRecord) => {
    if (!instituteId) return;
    setError(null);
    try {
      const res = await triggerPasswordReset(instituteId, member.uid);
      setResetStaff({ staff: member, link: res.resetLink });
      setSuccessMessage(`Password reset link generated for ${member.displayName}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate password reset.');
    }
  };

  // Handler: Export CSV
  const handleExportCsv = () => {
    const csvContent = exportStaffCsv(filteredStaff);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `staff_directory_${new Date().toISOString().substring(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const getRoleBadge = (role: ErpRole) => {
    switch (role) {
      case 'institute_owner':
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-800 border border-purple-200">Owner</span>;
      case 'institute_admin':
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800 border border-blue-200">Admin</span>;
      case 'accountant':
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200">Accountant</span>;
      case 'teacher':
        return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">Teacher</span>;
    }
  };

  const getStatusBadge = (status: MembershipStatus) => {
    switch (status) {
      case 'active':
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />Active</span>;
      case 'suspended':
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200"><span className="w-1.5 h-1.5 rounded-full bg-amber-500" />Suspended</span>;
      case 'revoked':
        return <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-50 text-rose-700 border border-rose-200"><span className="w-1.5 h-1.5 rounded-full bg-rose-500" />Revoked</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
              <span className="px-2.5 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 font-semibold">
                Institute Owner Console
              </span>
              <span>•</span>
              <span className="text-slate-700 font-medium">{activeInstitute?.name || 'Pradeep Classes'}</span>
              <span>•</span>
              <span>Academic Session {activeInstitute?.academicSession || '2026-2027'}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              User & Access Governance
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Provision trusted staff accounts, enforce role-based boundaries, revoke active sessions, and review security audit trails without developer intervention.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <FileDown className="w-4 h-4 text-slate-500" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCreatedInviteLink(null);
                setCreateModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-brand-primary text-white text-sm font-medium hover:bg-brand-primary/90 transition-colors shadow-xs cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add Staff</span>
            </button>
          </div>
        </div>

        {/* Quick KPI Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-6 mt-6 border-t border-slate-100">
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <div className="text-xs font-medium text-slate-500">Total Staff</div>
            <div className="text-xl font-bold text-slate-900 mt-1">{staffMetrics.total}</div>
          </div>
          <div className="p-3 bg-emerald-50/50 rounded-lg border border-emerald-100">
            <div className="text-xs font-medium text-emerald-700">Active Members</div>
            <div className="text-xl font-bold text-emerald-800 mt-1">{staffMetrics.active}</div>
          </div>
          <div className="p-3 bg-blue-50/50 rounded-lg border border-blue-100">
            <div className="text-xs font-medium text-blue-700">Admins</div>
            <div className="text-xl font-bold text-blue-800 mt-1">{staffMetrics.admins}</div>
          </div>
          <div className="p-3 bg-emerald-50/50 rounded-lg border border-emerald-100">
            <div className="text-xs font-medium text-emerald-700">Teachers</div>
            <div className="text-xl font-bold text-emerald-800 mt-1">{staffMetrics.teachers}</div>
          </div>
          <div className="p-3 bg-amber-50/50 rounded-lg border border-amber-100">
            <div className="text-xs font-medium text-amber-700">Accountants</div>
            <div className="text-xl font-bold text-amber-800 mt-1">{staffMetrics.accountants}</div>
          </div>
          <div className="p-3 bg-rose-50/50 rounded-lg border border-rose-100">
            <div className="text-xs font-medium text-rose-700">Suspended</div>
            <div className="text-xl font-bold text-rose-800 mt-1">{staffMetrics.suspended}</div>
          </div>
        </div>
      </section>

      {/* Notifications */}
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
          <button type="button" onClick={() => setSuccessMessage(null)} className="text-emerald-600 hover:text-emerald-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError(null)} className="text-rose-600 hover:text-rose-900">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Tabs */}
      <div className="border-b border-slate-200">
        <nav className="flex space-x-8" aria-label="Tabs">
          <button
            type="button"
            onClick={() => setActiveTab('access')}
            className={`py-3 px-1 border-b-2 font-medium text-sm flex items-center gap-2 cursor-pointer transition-colors ${
              activeTab === 'access'
                ? 'border-brand-primary text-brand-primary font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Staff Directory & Access</span>
            <span className="ml-1.5 px-2 py-0.5 text-xs rounded-full bg-slate-100 text-slate-600 font-semibold">
              {filteredStaff.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            className={`py-3 px-1 border-b-2 font-medium text-sm flex items-center gap-2 cursor-pointer transition-colors ${
              activeTab === 'audit'
                ? 'border-brand-primary text-brand-primary font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Security & Audit Trail</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('matrix')}
            className={`py-3 px-1 border-b-2 font-medium text-sm flex items-center gap-2 cursor-pointer transition-colors ${
              activeTab === 'matrix'
                ? 'border-brand-primary text-brand-primary font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Role Permissions Matrix</span>
          </button>
        </nav>
      </div>

      {/* TAB 1: Staff Directory & Access Management */}
      {activeTab === 'access' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search staff by name, email, or designation..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/20 focus:border-brand-primary"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                <Filter className="w-3.5 h-3.5" />
                <span>Filters:</span>
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-none"
              >
                <option value="all">All Roles</option>
                <option value="institute_admin">Admins</option>
                <option value="accountant">Accountants</option>
                <option value="teacher">Teachers</option>
                <option value="institute_owner">Owners</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="revoked">Revoked</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 focus:outline-none"
              >
                <option value="name">Sort by Name</option>
                <option value="role">Sort by Role</option>
                <option value="date">Sort by Date Added</option>
              </select>
            </div>
          </div>

          {/* Staff Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
                    <th className="px-6 py-3.5">Staff Member</th>
                    <th className="px-6 py-3.5">Role</th>
                    <th className="px-6 py-3.5">Designation</th>
                    <th className="px-6 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-400">
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-400" />
                        <span>Loading staff records...</span>
                      </td>
                    </tr>
                  ) : filteredStaff.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-500">
                        <Users className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                        <div className="font-medium text-slate-700">No staff members match the criteria.</div>
                        <p className="text-xs text-slate-400 mt-1">Try resetting search filters or add a new staff member.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredStaff.map((member) => {
                      const isCurrentSelf = member.uid === user?.uid;
                      const isOwner = member.role === 'institute_owner';

                      return (
                        <tr key={member.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-700 font-bold flex items-center justify-center shrink-0 border border-slate-200 text-xs">
                                {member.displayName.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <div className="font-medium text-slate-900 flex items-center gap-2">
                                  <span>{member.displayName}</span>
                                  {isCurrentSelf && (
                                    <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-normal">
                                      You
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                                  <span>{member.email || 'No email registered'}</span>
                                  {member.phone && (
                                    <>
                                      <span>•</span>
                                      <span>{member.phone}</span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="px-6 py-4">{getRoleBadge(member.role)}</td>

                          <td className="px-6 py-4">
                            <div className="text-slate-900 font-medium">{member.designation || 'Staff'}</div>
                            {member.department && <div className="text-xs text-slate-500">{member.department}</div>}
                          </td>

                          <td className="px-6 py-4">{getStatusBadge(member.status)}</td>

                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              {/* Details */}
                              <button
                                type="button"
                                onClick={() => setDetailsStaff(member)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                                title="View Complete Profile & Permissions"
                              >
                                <Users className="w-4 h-4" />
                              </button>

                              {/* Edit Role (Owner only, not on self) */}
                              {!isCurrentSelf && !isOwner && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRoleChangeStaff(member);
                                    setSelectedNewRole(member.role);
                                  }}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-purple-600 hover:bg-purple-50 transition-colors cursor-pointer"
                                  title="Change Role"
                                >
                                  <Edit2 className="w-4 h-4" />
                                </button>
                              )}

                              {/* Custom Permissions */}
                              {!isOwner && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPermissionsStaff(member);
                                    setSelectedCustomPerms(member.customPermissions || []);
                                  }}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                                  title="Configure Granular Permissions"
                                >
                                  <Shield className="w-4 h-4" />
                                </button>
                              )}

                              {/* Password Reset Trigger */}
                              {!isCurrentSelf && member.status === 'active' && (
                                <button
                                  type="button"
                                  onClick={() => handleTriggerReset(member)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 transition-colors cursor-pointer"
                                  title="Trigger Password Reset Link"
                                >
                                  <KeyRound className="w-4 h-4" />
                                </button>
                              )}

                              {/* Revoke Sessions */}
                              {!isCurrentSelf && member.status === 'active' && (
                                <button
                                  type="button"
                                  onClick={() => setRevokeSessionStaff(member)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                  title="Revoke Active Sessions"
                                >
                                  <LogOut className="w-4 h-4" />
                                </button>
                              )}

                              {/* Suspend / Reactivate */}
                              {!isCurrentSelf && !isOwner && member.status !== 'revoked' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActionConfirmStaff({
                                      staff: member,
                                      action: member.status === 'active' ? 'suspend' : 'reactivate',
                                    })
                                  }
                                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                    member.status === 'active'
                                      ? 'text-slate-500 hover:text-amber-600 hover:bg-amber-50'
                                      : 'text-slate-500 hover:text-emerald-600 hover:bg-emerald-50'
                                  }`}
                                  title={member.status === 'active' ? 'Suspend Account' : 'Reactivate Account'}
                                >
                                  {member.status === 'active' ? <UserMinus className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                                </button>
                              )}

                              {/* Revoke Membership */}
                              {!isCurrentSelf && !isOwner && member.status !== 'revoked' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActionConfirmStaff({
                                      staff: member,
                                      action: 'revoke',
                                    })
                                  }
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                  title="Permanently Revoke Membership"
                                >
                                  <ShieldAlert className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Audit Trail & Activity Log */}
      {activeTab === 'audit' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Security & Activity Audit Log</h3>
              <p className="text-xs text-slate-500">Immutable record of staff creations, role changes, session terminations, and security events.</p>
            </div>
            <button
              type="button"
              onClick={loadAuditLogs}
              disabled={auditLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${auditLoading ? 'animate-spin' : ''}`} />
              <span>Refresh Log</span>
            </button>
          </div>

          <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
            {auditLoading ? (
              <div className="py-12 text-center text-slate-400">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-slate-400" />
                <span>Loading audit trail...</span>
              </div>
            ) : auditLogs.length === 0 ? (
              <div className="py-12 text-center text-slate-500">
                <Activity className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                <div className="font-medium text-slate-700">No audit events recorded yet.</div>
                <p className="text-xs text-slate-400 mt-1">Actions performed by administrators will appear here automatically.</p>
              </div>
            ) : (
              auditLogs.map((log) => (
                <div key={log.id} className="p-4 hover:bg-slate-50 transition-colors flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 text-slate-600 mt-0.5">
                    <Activity className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-xs text-slate-900 bg-slate-100 px-2 py-0.5 rounded font-mono">
                        {log.action}
                      </span>
                      <span className="text-xs text-slate-400">•</span>
                      <span className="text-xs text-slate-500">
                        by <strong className="text-slate-700 font-medium">{log.actorRole}</strong> (UID: {log.actorUid.substring(0, 8)}...)
                      </span>
                      {log.targetUid && (
                        <span className="text-xs text-slate-500">
                          → target UID: <code className="bg-slate-50 px-1 rounded text-slate-700">{log.targetUid.substring(0, 8)}...</code>
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 mt-1 flex items-center gap-3">
                      <span>{log.timestamp ? new Date(log.timestamp).toLocaleString() : 'Recent'}</span>
                      {log.ipAddress && <span>IP: {log.ipAddress}</span>}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Role Permissions Matrix */}
      {activeTab === 'matrix' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-6">
          <div>
            <h3 className="font-bold text-slate-900 text-lg">Four-Tier Institutional Authority Matrix</h3>
            <p className="text-sm text-slate-500 mt-1">
              Pradeep Classes ERP enforces hard boundary isolation at the database level and API layer.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {Object.values(ROLE_DEFINITIONS).map((def) => (
              <div key={def.role} className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-900">{def.label}</span>
                  {getRoleBadge(def.role)}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{def.description}</p>
                <div className="pt-2 border-t border-slate-200">
                  <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Granted Authorities:</div>
                  <ul className="space-y-1 text-xs text-slate-600">
                    {def.permissions.slice(0, 6).map((p) => (
                      <li key={p} className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span className="font-mono text-[11px]">{p}</span>
                      </li>
                    ))}
                    {def.permissions.length > 6 && (
                      <li className="text-[11px] text-slate-400 pl-4.5">
                        +{def.permissions.length - 6} more granular permissions
                      </li>
                    )}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL 1: Add Staff Member */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-lg">Provision New Staff Account</h3>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createdInviteLink ? (
              <div className="space-y-4 py-2">
                <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
                  <div className="font-semibold flex items-center gap-2 mb-1">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Staff Account Provisioned Successfully!</span>
                  </div>
                  <p className="text-xs text-emerald-700">
                    A secure account setup link has been generated. Share this link with the staff member to complete their password setup.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Onboarding / Reset Link</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={createdInviteLink}
                      className="w-full text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(createdInviteLink);
                        setSuccessMessage('Invitation link copied to clipboard.');
                      }}
                      className="px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 text-xs font-semibold cursor-pointer shrink-0"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCreateModalOpen(false);
                      setCreatedInviteLink(null);
                    }}
                    className="px-4 py-2 rounded-lg bg-brand-primary text-white text-xs font-semibold hover:bg-brand-primary/90"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Staff Role *</label>
                  <select
                    value={newStaff.role}
                    onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value as ErpRole })}
                    className="w-full border border-slate-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-brand-primary/20"
                    required
                  >
                    <option value="teacher">Teacher (Faculty / Classroom Instructor)</option>
                    <option value="accountant">Accountant (Fee Collection & Invoicing)</option>
                    <option value="institute_admin">Institute Admin (Operational Management)</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rahul Sharma"
                      value={newStaff.displayName}
                      onChange={(e) => setNewStaff({ ...newStaff, displayName: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-brand-primary/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Institutional Email *</label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. rahul@pradeepclasses.in"
                      value={newStaff.email}
                      onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-brand-primary/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Designation</label>
                    <input
                      type="text"
                      placeholder="e.g. Senior Physics Faculty"
                      value={newStaff.designation}
                      onChange={(e) => setNewStaff({ ...newStaff, designation: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-brand-primary/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
                    <input
                      type="tel"
                      placeholder="+91 9876543210"
                      value={newStaff.phone}
                      onChange={(e) => setNewStaff({ ...newStaff, phone: e.target.value })}
                      className="w-full border border-slate-300 rounded-lg p-2 text-sm focus:ring-2 focus:ring-brand-primary/20"
                    />
                  </div>
                </div>

                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-800 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <span>Account will be securely provisioned via Firebase Admin SDK with zero plaintext passwords stored.</span>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setCreateModalOpen(false)}
                    className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 bg-brand-primary text-white rounded-lg text-xs font-semibold hover:bg-brand-primary/90 cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? 'Provisioning...' : 'Provision Account'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL 2: Change Role */}
      {roleChangeStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-slate-900 text-lg">Change Staff Role</h3>
            <p className="text-xs text-slate-500">
              Update authorized role for <strong>{roleChangeStaff.displayName}</strong>.
            </p>

            <form onSubmit={handleRoleChangeSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Assigned Role</label>
                <select
                  value={selectedNewRole}
                  onChange={(e) => setSelectedNewRole(e.target.value as ErpRole)}
                  className="w-full border border-slate-300 rounded-lg p-2 text-sm"
                >
                  <option value="teacher">Teacher</option>
                  <option value="accountant">Accountant</option>
                  <option value="institute_admin">Institute Admin</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRoleChangeStaff(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-purple-600 text-white rounded-lg text-xs font-semibold hover:bg-purple-700 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Updating...' : 'Update Role'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Granular Permissions */}
      {permissionsStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-lg">Granular Permissions</h3>
                <p className="text-xs text-slate-500">Staff: {permissionsStaff.displayName} ({permissionsStaff.role})</p>
              </div>
              <button type="button" onClick={() => setPermissionsStaff(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePermissionsSubmit} className="space-y-4 overflow-y-auto flex-1 pr-1">
              <div className="space-y-2">
                {ALL_PERMISSIONS.map((perm) => {
                  const isChecked = selectedCustomPerms.includes(perm);
                  return (
                    <label key={perm} className="flex items-center gap-2.5 p-2 rounded-lg border border-slate-100 hover:bg-slate-50 cursor-pointer text-xs">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedCustomPerms([...selectedCustomPerms, perm]);
                          } else {
                            setSelectedCustomPerms(selectedCustomPerms.filter((p) => p !== perm));
                          }
                        }}
                        className="rounded border-slate-300 text-brand-primary focus:ring-brand-primary"
                      />
                      <span className="font-mono text-slate-700">{perm}</span>
                    </label>
                  );
                })}
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPermissionsStaff(null)}
                  className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-brand-primary text-white rounded-lg text-xs font-semibold hover:bg-brand-primary/90 cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : 'Save Permissions'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: Action Confirm (Suspend / Reactivate / Revoke) */}
      {actionConfirmStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3 text-amber-600">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="font-bold text-slate-900 text-lg capitalize">{actionConfirmStaff.action} Staff Account</h3>
            </div>

            <p className="text-sm text-slate-600">
              Are you sure you want to {actionConfirmStaff.action} the account for{' '}
              <strong>{actionConfirmStaff.staff.displayName}</strong>?
            </p>

            {actionConfirmStaff.action === 'revoke' && (
              <p className="text-xs text-rose-600 bg-rose-50 p-3 rounded-lg border border-rose-200">
                Warning: Revocation permanently removes all permissions and terminates all active sessions immediately.
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setActionConfirmStaff(null)}
                className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleActionConfirm}
                disabled={submitting}
                className={`px-4 py-2 rounded-lg text-xs font-semibold text-white cursor-pointer disabled:opacity-50 ${
                  actionConfirmStaff.action === 'revoke'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-amber-600 hover:bg-amber-700'
                }`}
              >
                {submitting ? 'Processing...' : `Confirm ${actionConfirmStaff.action}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: Revoke Session Confirm */}
      {revokeSessionStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <LogOut className="w-6 h-6 shrink-0" />
              <h3 className="font-bold text-slate-900 text-lg">Revoke Active Sessions</h3>
            </div>

            <p className="text-sm text-slate-600">
              This will immediately invalidate all refresh tokens for <strong>{revokeSessionStaff.displayName}</strong>. They will be logged out of all active devices upon their next request.
            </p>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setRevokeSessionStaff(null)}
                className="px-4 py-2 border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRevokeSession}
                disabled={submitting}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {submitting ? 'Revoking...' : 'Terminate Sessions'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: Password Reset Link Display */}
      {resetStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-lg">Password Reset Link</h3>
              <button type="button" onClick={() => setResetStaff(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Share this link with <strong>{resetStaff.staff.displayName}</strong> ({resetStaff.staff.email}) to allow them to reset their password:
            </p>

            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={resetStaff.link || ''}
                className="w-full text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-800"
              />
              <button
                type="button"
                onClick={() => {
                  if (resetStaff.link) {
                    navigator.clipboard.writeText(resetStaff.link);
                    setSuccessMessage('Reset link copied to clipboard.');
                  }
                }}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 rounded-lg text-slate-700 text-xs font-semibold cursor-pointer shrink-0"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setResetStaff(null)}
                className="px-4 py-2 rounded-lg bg-brand-primary text-white text-xs font-semibold hover:bg-brand-primary/90"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DRAWER: Staff Details */}
      {detailsStaff && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50">
          <div className="bg-white w-full max-w-md h-full shadow-2xl p-6 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-800 font-bold flex items-center justify-center border border-slate-200 text-lg">
                    {detailsStaff.displayName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-lg">{detailsStaff.displayName}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      {getRoleBadge(detailsStaff.role)}
                      {getStatusBadge(detailsStaff.status)}
                    </div>
                  </div>
                </div>
                <button type="button" onClick={() => setDetailsStaff(null)} className="text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <span className="text-slate-400 font-medium block mb-1">Institutional Email</span>
                  <span className="text-slate-800 font-mono text-sm">{detailsStaff.email || 'None registered'}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium block mb-1">Phone</span>
                  <span className="text-slate-800 text-sm">{detailsStaff.phone || 'None provided'}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium block mb-1">Designation & Department</span>
                  <span className="text-slate-800 font-medium text-sm">
                    {detailsStaff.designation || 'Staff'} {detailsStaff.department ? `(${detailsStaff.department})` : ''}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium block mb-1">Account UID</span>
                  <span className="text-slate-600 font-mono">{detailsStaff.uid}</span>
                </div>
                <div>
                  <span className="text-slate-400 font-medium block mb-1">Created Date</span>
                  <span className="text-slate-600">
                    {detailsStaff.createdAt ? new Date(String(detailsStaff.createdAt)).toLocaleString() : 'System Default'}
                  </span>
                </div>
                {detailsStaff.customPermissions && detailsStaff.customPermissions.length > 0 && (
                  <div>
                    <span className="text-slate-400 font-medium block mb-1">Custom Permissions</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {detailsStaff.customPermissions.map((p) => (
                        <span key={p} className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] font-mono">
                          {p}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-6 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDetailsStaff(null)}
                className="w-full py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
