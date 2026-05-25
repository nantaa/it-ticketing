'use client';
import { useState } from 'react';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import {
  Shield, UserCheck, User as UserIcon, Plus, Pencil, Trash2, X,
  ChevronDown, Check, Info,
} from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────
type RoleKey = 'admin' | 'agent' | 'user';

interface Permission {
  id: string;
  label: string;
  description: string;
  group: string;
}

interface Role {
  id: number;
  key: RoleKey | string;
  name: string;
  description: string;
  color: string;
  bg: string;
  icon: React.ElementType;
  userCount: number;
  permissions: string[];
  isSystem: boolean;
}

// ── Static permission catalogue ───────────────────────────────────────────────
const ALL_PERMISSIONS: Permission[] = [
  // Tickets
  { id: 'tickets.view_all', label: 'View all tickets', description: 'See every ticket in the system', group: 'Tickets' },
  { id: 'tickets.view_own', label: 'View own tickets', description: 'Only see tickets they submitted', group: 'Tickets' },
  { id: 'tickets.create', label: 'Create tickets', description: 'Submit new support requests', group: 'Tickets' },
  { id: 'tickets.update', label: 'Update tickets', description: 'Change status, priority, assignment', group: 'Tickets' },
  { id: 'tickets.delete', label: 'Delete tickets', description: 'Permanently remove tickets', group: 'Tickets' },
  { id: 'tickets.assign', label: 'Assign tickets', description: 'Assign tickets to agents', group: 'Tickets' },
  // Messages
  { id: 'messages.reply', label: 'Reply to tickets', description: 'Send public replies on tickets', group: 'Messages' },
  { id: 'messages.internal', label: 'Write internal notes', description: 'Post notes only visible to agents', group: 'Messages' },
  // Users
  { id: 'users.view', label: 'View users', description: 'Browse the user directory', group: 'Users' },
  { id: 'users.manage', label: 'Manage users', description: 'Create, edit, and delete users', group: 'Users' },
  // Admin
  { id: 'admin.categories', label: 'Manage categories', description: 'Create/edit ticket categories', group: 'Admin' },
  { id: 'admin.sla', label: 'Manage SLA rules', description: 'Configure SLA policy per priority', group: 'Admin' },
  { id: 'admin.roles', label: 'Manage roles', description: 'View and edit role permissions', group: 'Admin' },
  { id: 'admin.reports', label: 'View reports', description: 'Access analytics and reporting', group: 'Admin' },
  { id: 'admin.whatsapp', label: 'WhatsApp settings', description: 'Manage WA integration config', group: 'Admin' },
];

const PERMISSION_GROUPS = Array.from(new Set(ALL_PERMISSIONS.map((p) => p.group)));

// ── Default roles ─────────────────────────────────────────────────────────────
const DEFAULT_ROLES: Role[] = [
  {
    id: 1,
    key: 'admin',
    name: 'Administrator',
    description: 'Full access to all system features including user management, SLA config, and reports.',
    color: 'text-red-400',
    bg: 'bg-red-400/10 border-red-400/20',
    icon: Shield,
    userCount: 1,
    isSystem: true,
    permissions: ALL_PERMISSIONS.map((p) => p.id),
  },
  {
    id: 2,
    key: 'agent',
    name: 'Support Agent',
    description: 'Can manage and respond to tickets, write internal notes, but cannot access admin settings.',
    color: 'text-amber-400',
    bg: 'bg-amber-400/10 border-amber-400/20',
    icon: UserCheck,
    userCount: 2,
    isSystem: true,
    permissions: [
      'tickets.view_all', 'tickets.create', 'tickets.update', 'tickets.assign',
      'messages.reply', 'messages.internal', 'users.view',
    ],
  },
  {
    id: 3,
    key: 'user',
    name: 'End User',
    description: 'Portal-only access. Can submit tickets and view their own requests.',
    color: 'text-sky-400',
    bg: 'bg-sky-400/10 border-sky-400/20',
    icon: UserIcon,
    userCount: 2,
    isSystem: true,
    permissions: ['tickets.view_own', 'tickets.create', 'messages.reply'],
  },
];

// ── Modal: Edit permissions ───────────────────────────────────────────────────
function PermissionsModal({
  role,
  onClose,
  onSave,
}: {
  role: Role;
  onClose: () => void;
  onSave: (perms: string[]) => void;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set(role.permissions));
  const [openGroup, setOpenGroup] = useState<string | null>(PERMISSION_GROUPS[0]);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const toggleGroup = (group: string) => {
    const groupIds = ALL_PERMISSIONS.filter((p) => p.group === group).map((p) => p.id);
    const allSelected = groupIds.every((id) => selected.has(id));
    setSelected((prev) => {
      const next = new Set(prev);
      if (allSelected) groupIds.forEach((id) => next.delete(id));
      else groupIds.forEach((id) => next.add(id));
      return next;
    });
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#13181f] border border-white/10 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.07]">
          <div>
            <h2 className="text-base font-bold text-white">Edit Permissions — {role.name}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{selected.size} of {ALL_PERMISSIONS.length} permissions granted</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/5 text-slate-500 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
          {PERMISSION_GROUPS.map((group) => {
            const groupPerms = ALL_PERMISSIONS.filter((p) => p.group === group);
            const selectedCount = groupPerms.filter((p) => selected.has(p.id)).length;
            const allSelected = selectedCount === groupPerms.length;
            const isOpen = openGroup === group;

            return (
              <div key={group} className="bg-white/[0.02] border border-white/[0.06] rounded-xl overflow-hidden">
                {/* Group header */}
                <button
                  onClick={() => setOpenGroup(isOpen ? null : group)}
                  className="w-full flex items-center justify-between px-4 py-3 hover:bg-white/[0.03] transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); toggleGroup(group); }}
                      className={`w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 transition-colors ${
                        allSelected ? 'bg-sky-500 border-sky-500' : 'border-white/20 hover:border-white/40'
                      }`}
                    >
                      {allSelected && <Check className="w-2.5 h-2.5 text-white" />}
                    </button>
                    <span className="text-sm font-medium text-white">{group}</span>
                    <span className="text-xs text-slate-500">{selectedCount}/{groupPerms.length}</span>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Permissions */}
                {isOpen && (
                  <div className="border-t border-white/[0.06] divide-y divide-white/[0.04]">
                    {groupPerms.map((perm) => (
                      <button
                        key={perm.id}
                        onClick={() => toggle(perm.id)}
                        className="w-full flex items-start gap-3 px-4 py-3 hover:bg-white/[0.02] transition-colors text-left"
                      >
                        <div className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center flex-shrink-0 transition-colors ${
                          selected.has(perm.id) ? 'bg-sky-500 border-sky-500' : 'border-white/20'
                        }`}>
                          {selected.has(perm.id) && <Check className="w-2.5 h-2.5 text-white" />}
                        </div>
                        <div>
                          <p className="text-sm text-slate-200">{perm.label}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{perm.description}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/[0.07]">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-400 hover:text-white border border-white/10 hover:border-white/20 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => onSave(Array.from(selected))}
            className="px-4 py-2 text-sm font-medium bg-sky-500 hover:bg-sky-400 text-white rounded-lg transition-colors"
          >
            Save Permissions
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Modal: Add/Edit role ──────────────────────────────────────────────────────
function RoleFormModal({
  initial,
  onClose,
  onSave,
}: {
  initial?: Partial<Role>;
  onClose: () => void;
  onSave: (data: Partial<Role>) => void;
}) {
  const [form, setForm] = useState({
    name: initial?.name ?? '',
    description: initial?.description ?? '',
    color: initial?.color ?? 'text-sky-400',
  });

  const colorOptions = [
    { value: 'text-sky-400', label: 'Sky', swatch: 'bg-sky-400' },
    { value: 'text-emerald-400', label: 'Emerald', swatch: 'bg-emerald-400' },
    { value: 'text-purple-400', label: 'Purple', swatch: 'bg-purple-400' },
    { value: 'text-amber-400', label: 'Amber', swatch: 'bg-amber-400' },
    { value: 'text-pink-400', label: 'Pink', swatch: 'bg-pink-400' },
    { value: 'text-red-400', label: 'Red', swatch: 'bg-red-400' },
  ];

  const bgMap: Record<string, string> = {
    'text-sky-400': 'bg-sky-400/10 border-sky-400/20',
    'text-emerald-400': 'bg-emerald-400/10 border-emerald-400/20',
    'text-purple-400': 'bg-purple-400/10 border-purple-400/20',
    'text-amber-400': 'bg-amber-400/10 border-amber-400/20',
    'text-pink-400': 'bg-pink-400/10 border-pink-400/20',
    'text-red-400': 'bg-red-400/10 border-red-400/20',
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#13181f] border border-white/10 rounded-2xl w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.07]">
          <h2 className="text-base font-bold text-white">{initial?.id ? 'Edit Role' : 'Create New Role'}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/5 text-slate-500 hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-400">Role Name <span className="text-red-400">*</span></label>
            <input
              id="role-name-input"
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Supervisor"
              className="w-full h-10 px-3 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-sky-500/60"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-400">Description</label>
            <textarea
              id="role-description-input"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              placeholder="Describe what this role can do..."
              className="w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder:text-slate-600 resize-none focus:outline-none focus:ring-1 focus:ring-sky-500/60"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-400">Badge Color</label>
            <div className="flex flex-wrap gap-2">
              {colorOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setForm({ ...form, color: opt.value })}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border transition-all ${
                    form.color === opt.value
                      ? 'bg-white/10 border-white/20 text-white'
                      : 'border-white/5 text-slate-500 hover:border-white/10'
                  }`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full ${opt.swatch}`} />
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/[0.07]">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-slate-400 hover:text-white border border-white/10 hover:border-white/20 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            id="save-role-btn"
            disabled={!form.name.trim()}
            onClick={() => onSave({ ...form, bg: bgMap[form.color] ?? 'bg-sky-400/10 border-sky-400/20', icon: UserIcon, permissions: [] })}
            className="px-4 py-2 text-sm font-medium bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-white rounded-lg transition-colors"
          >
            {initial?.id ? 'Save Changes' : 'Create Role'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function AdminRolesPage() {
  const [roles, setRoles] = useState<Role[]>(DEFAULT_ROLES);
  const [editingPerms, setEditingPerms] = useState<Role | null>(null);
  const [editingForm, setEditingForm] = useState<Role | null>(null);
  const [creatingForm, setCreatingForm] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const handleSavePermissions = (perms: string[]) => {
    if (!editingPerms) return;
    setRoles((prev) => prev.map((r) => r.id === editingPerms.id ? { ...r, permissions: perms } : r));
    setEditingPerms(null);
  };

  const handleSaveForm = (data: Partial<Role>) => {
    if (editingForm) {
      setRoles((prev) => prev.map((r) => r.id === editingForm.id ? { ...r, ...data } : r));
      setEditingForm(null);
    } else {
      const newRole: Role = {
        id: Date.now(),
        key: data.name?.toLowerCase().replace(/\s+/g, '_') ?? 'custom',
        name: data.name ?? 'New Role',
        description: data.description ?? '',
        color: data.color ?? 'text-sky-400',
        bg: data.bg ?? 'bg-sky-400/10 border-sky-400/20',
        icon: UserIcon,
        userCount: 0,
        isSystem: false,
        permissions: [],
      };
      setRoles((prev) => [...prev, newRole]);
      setCreatingForm(false);
    }
  };

  const handleDelete = (id: number) => {
    setRoles((prev) => prev.filter((r) => r.id !== id));
    setDeleteConfirm(null);
  };

  return (
    <DashboardLayout>
      <div className="space-y-5 slide-in">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Roles & Permissions</h2>
            <p className="text-sm text-slate-500 mt-0.5">{roles.length} roles configured</p>
          </div>
          <button
            id="add-role-btn"
            onClick={() => setCreatingForm(true)}
            className="flex items-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Role
          </button>
        </div>

        {/* Info banner */}
        <div className="flex items-start gap-3 px-4 py-3 bg-sky-500/5 border border-sky-500/20 rounded-xl">
          <Info className="w-4 h-4 text-sky-400 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-sky-300/80">
            System roles <span className="font-medium text-sky-300">(Admin, Agent, User)</span> cannot be deleted, but their permissions can be edited. Custom roles can be fully managed.
          </p>
        </div>

        {/* Role cards */}
        <div className="grid grid-cols-1 gap-4">
          {roles.map((role) => {
            const Icon = role.icon;
            return (
              <div
                key={role.id}
                className="bg-[#13181f] border border-white/[0.07] rounded-xl p-5 hover:border-white/[0.12] transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  {/* Left: role info */}
                  <div className="flex items-start gap-4 flex-1 min-w-0">
                    <div className={`w-10 h-10 rounded-xl border ${role.bg} flex items-center justify-center flex-shrink-0`}>
                      <Icon className={`w-5 h-5 ${role.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-sm font-semibold text-white">{role.name}</h3>
                        {role.isSystem && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold uppercase tracking-wider bg-white/[0.05] text-slate-500 border border-white/5">
                            System
                          </span>
                        )}
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${role.bg} ${role.color}`}>
                          {role.userCount} user{role.userCount !== 1 ? 's' : ''}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{role.description}</p>

                      {/* Permission summary chips */}
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {PERMISSION_GROUPS.map((group) => {
                          const groupPerms = ALL_PERMISSIONS.filter((p) => p.group === group);
                          const granted = groupPerms.filter((p) => role.permissions.includes(p.id)).length;
                          if (granted === 0) return null;
                          return (
                            <span
                              key={group}
                              className="px-2 py-0.5 rounded-full text-[10px] bg-white/[0.04] border border-white/[0.07] text-slate-400"
                            >
                              {group}: {granted}/{groupPerms.length}
                            </span>
                          );
                        })}
                        {role.permissions.length === 0 && (
                          <span className="text-[10px] text-slate-600 italic">No permissions granted</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: actions */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      id={`edit-perms-${role.key}`}
                      onClick={() => setEditingPerms(role)}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-white border border-white/[0.07] hover:border-white/[0.15] rounded-lg transition-colors"
                    >
                      <Shield className="w-3.5 h-3.5" />
                      Permissions
                    </button>
                    {!role.isSystem && (
                      <>
                        <button
                          id={`edit-role-${role.id}`}
                          onClick={() => setEditingForm(role)}
                          className="p-1.5 text-slate-500 hover:text-white border border-white/[0.07] hover:border-white/[0.15] rounded-lg transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          id={`delete-role-${role.id}`}
                          onClick={() => setDeleteConfirm(role.id)}
                          className="p-1.5 text-slate-500 hover:text-red-400 border border-white/[0.07] hover:border-red-400/20 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Delete confirm inline */}
                {deleteConfirm === role.id && (
                  <div className="mt-4 pt-4 border-t border-white/[0.07] flex items-center justify-between">
                    <p className="text-sm text-red-400">Delete <span className="font-medium">{role.name}</span>? This action cannot be undone.</p>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setDeleteConfirm(null)}
                        className="px-3 py-1.5 text-xs text-slate-400 border border-white/10 rounded-lg hover:text-white transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        id={`confirm-delete-${role.id}`}
                        onClick={() => handleDelete(role.id)}
                        className="px-3 py-1.5 text-xs font-medium bg-red-500 hover:bg-red-400 text-white rounded-lg transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Modals */}
      {editingPerms && (
        <PermissionsModal
          role={editingPerms}
          onClose={() => setEditingPerms(null)}
          onSave={handleSavePermissions}
        />
      )}
      {(editingForm || creatingForm) && (
        <RoleFormModal
          initial={editingForm ?? {}}
          onClose={() => { setEditingForm(null); setCreatingForm(false); }}
          onSave={handleSaveForm}
        />
      )}
    </DashboardLayout>
  );
}
