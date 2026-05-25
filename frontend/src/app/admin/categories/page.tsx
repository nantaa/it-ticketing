'use client';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { mockCategories } from '@/lib/mock-data';
import { PRIORITY_CONFIG } from '@/lib/utils';
import { Plus, Tag } from 'lucide-react';

export default function AdminCategoriesPage() {
  return (
    <DashboardLayout>
      <div className="space-y-5 slide-in max-w-3xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">Ticket Categories</h2>
            <p className="text-sm text-slate-500 mt-0.5">{mockCategories.length} categories</p>
          </div>
          <button
            id="add-category-btn"
            className="flex items-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Category
          </button>
        </div>

        <div className="bg-[#13181f] border border-white/[0.07] rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.07]">
                <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Category</th>
                <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider hidden md:table-cell">Description</th>
                <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Default Priority</th>
                <th className="text-left px-4 py-3 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {mockCategories.map((cat) => {
                const pCfg = PRIORITY_CONFIG[cat.default_priority];
                return (
                  <tr key={cat.id} className="border-b border-white/[0.04] hover:bg-white/[0.02] transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center">
                          <Tag className="w-3.5 h-3.5 text-sky-400" />
                        </div>
                        <span className="font-medium text-white">{cat.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 hidden md:table-cell">
                      <span className="text-xs text-slate-500">{cat.description}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${pCfg.bg} ${pCfg.color}`}>
                        {pCfg.icon} {pCfg.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <button className="text-xs text-sky-400 hover:text-sky-300 transition-colors">Edit</button>
                        <span className="text-slate-700">·</span>
                        <button className="text-xs text-red-400 hover:text-red-300 transition-colors">Delete</button>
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
