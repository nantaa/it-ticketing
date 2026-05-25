'use client';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { mockUsers } from '@/lib/mock-data';
import { User } from '@/lib/types';
import { formatDate } from '@/lib/utils';
import { Plus, Search, Shield, UserCheck, User as UserIcon } from 'lucide-react';
import { useState } from 'react';

const ROLE_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  admin: { label: 'Admin', color: 'text-red-400', bg: 'bg-red-400/10 border border-red-400/20' },
  agent: { label: 'Agent', color: 'text-amber-400', bg: 'bg-amber-400/10 border border-amber-400/20' },
  user: { label: 'User', color: 'text-sky-400', bg: 'bg-sky-400/10 border border-sky-400/20' },
};

export default function AdminUsersPage() {
  const [search, setSearch] = useState('');
  const filtered = mockUsers.filter((u) =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <DashboardLayout>
      <div className="space-y-5 slide-in">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">User Management</h2>
            <p className="text-sm text-slate-500 mt-0.5">{filtered.length} users</p>
          </div>
          <button
            id="add-user-btn"
            className="flex items-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add User
          </button>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            id="user-search"
            type="text"
            placeholder="Search users..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-10 pl-9 pr-4 bg-white/5 border border-white/10 rounded-lg text-sm text-slate-300 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-sky-500/50 max-w-sm"
          />
        </div>

        <div className="bg-[#13181f] border border-white/[0.07] rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.07]">
                <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">User</th>
                <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden md:table-cell">Email</th>
                <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Role</th>
                <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden lg:table-cell">Joined</th>
                <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user: User) => {
                const roleCfg = ROLE_CONFIG[user.role];
                return (
                  <tr key={user.id} className="border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-sm font-bold text-white flex-shrink-0">
                          {user.name.charAt(0)}
                        </div>
                        <span className="font-medium text-white text-sm">{user.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 hidden md:table-cell">
                      <span className="text-xs text-slate-400">{user.email}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${roleCfg.bg} ${roleCfg.color}`}>
                        {user.role === 'admin' && <Shield className="w-2.5 h-2.5" />}
                        {user.role === 'agent' && <UserCheck className="w-2.5 h-2.5" />}
                        {user.role === 'user' && <UserIcon className="w-2.5 h-2.5" />}
                        {roleCfg.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 hidden lg:table-cell">
                      <span className="text-xs text-slate-500">{formatDate(user.created_at)}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <button className="text-xs text-sky-400 hover:text-sky-300 transition-colors">Edit</button>
                        <span className="text-slate-700">·</span>
                        <button className="text-xs text-red-400 hover:text-red-300 transition-colors">Remove</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardLayout>
  );
}
