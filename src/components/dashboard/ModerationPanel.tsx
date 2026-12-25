import React, { useState } from 'react';
import { AonixIcon } from '../../../packages/icons/src/AonixIcons.tsx';
import type { GuildSnapshot } from '../../types/aonix.ts';

interface ModerationPanelProps {
  snapshot: GuildSnapshot;
  onCreateCase: (payload: {
    action: string;
    targetUser: string;
    targetId: string;
    reason: string;
    evidence: string;
    duration: string;
  }) => Promise<void>;
  onUpdateAppeal: (caseId: number, status: 'open' | 'approved' | 'rejected') => Promise<void>;
  busy: boolean;
}

export function ModerationPanel({
  snapshot,
  onCreateCase,
  onUpdateAppeal,
  busy,
}: ModerationPanelProps) {
  const [filter, setFilter] = useState('all');
  const [action, setAction] = useState('ban');
  const [targetUser, setTargetUser] = useState('');
  const [targetId, setTargetId] = useState('');
  const [reason, setReason] = useState('');
  const [evidence, setEvidence] = useState('');
  const [duration, setDuration] = useState('Permanent');

  const cases =
    filter === 'all'
      ? snapshot.cases
      : filter === 'appeals'
        ? snapshot.cases.filter((c) => c.appealStatus !== 'none')
        : snapshot.cases.filter((c) => c.action === filter);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUser.trim() || !targetId.trim() || !reason.trim()) return;
    await onCreateCase({
      action,
      targetUser: targetUser.trim(),
      targetId: targetId.trim(),
      reason: reason.trim(),
      evidence: evidence.trim(),
      duration: duration.trim() || 'Record',
    });
    setTargetUser('');
    setTargetId('');
    setReason('');
    setEvidence('');
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <AonixIcon name="mod-case" className="w-5 h-5 text-[#F87171]" />
          <h1 className="text-2xl font-semibold text-white">Moderation & Case Ledger</h1>
        </div>
        <p className="text-sm text-zinc-400">
          Structured enforcement actions, preserved evidence, and appeal reviews for {snapshot.guild.name}.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="aonix-card rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-white">Direct Enforcement Action</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Choose an action below to immediately execute and record in the moderation case ledger.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { key: 'ban', label: 'BAN' },
            { key: 'kick', label: 'KICK' },
            { key: 'timeout', label: 'TIMEOUT' },
            { key: 'quarantine', label: 'QUARANTINE' },
            { key: 'warn', label: 'WARN' },
            { key: 'mute', label: 'MUTE' },
            { key: 'purge', label: 'PURGE' },
            { key: 'slowmode', label: 'SLOWMODE' },
          ].map((btn) => (
            <button
              key={btn.key}
              type="button"
              onClick={() => setAction(btn.key)}
              className={`px-3.5 py-2 text-xs font-mono font-semibold rounded-lg border transition-all cursor-pointer ${
                action === btn.key
                  ? btn.key === 'ban' || btn.key === 'quarantine'
                    ? 'aonix-btn-crimson text-white'
                    : 'bg-white text-black border-white'
                  : 'bg-[#050506] text-zinc-300 border-white/10 hover:border-red-500/40'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={targetUser}
            onChange={(e) => setTargetUser(e.target.value)}
            placeholder="Target username"
            className="px-3.5 py-2.5 text-sm bg-[#050506] text-white border border-white/10 focus:border-red-500 rounded-lg focus:outline-none"
          />
          <input
            type="text"
            required
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
            placeholder="Discord user ID"
            className="px-3.5 py-2.5 text-sm bg-[#050506] text-white border border-white/10 focus:border-red-500 rounded-lg font-mono focus:outline-none"
          />
          <input
            type="text"
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            placeholder="Duration (e.g. Permanent / 24h)"
            className="px-3.5 py-2.5 text-sm bg-[#050506] text-white border border-white/10 focus:border-red-500 rounded-lg focus:outline-none"
          />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for action"
            className="px-3.5 py-2.5 text-sm bg-[#050506] text-white border border-white/10 focus:border-red-500 rounded-lg focus:outline-none"
          />
          <input
            type="text"
            value={evidence}
            onChange={(e) => setEvidence(e.target.value)}
            placeholder="Evidence summary or incident code"
            className="px-3.5 py-2.5 text-sm bg-[#050506] text-white border border-white/10 focus:border-red-500 rounded-lg focus:outline-none"
          />
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2.5 text-sm font-semibold text-white aonix-btn-crimson rounded-lg cursor-pointer disabled:opacity-60 uppercase tracking-wide"
          >
            Execute {action}
          </button>
        </div>
      </form>

      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0D0D10] aonix-hairline rounded-lg w-fit">
        {['all', 'quarantine', 'timeout', 'ban', 'warn', 'appeals'].map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
              filter === f ? 'bg-[#DC2626] text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="aonix-card rounded-xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/[0.09] text-xs text-zinc-400">
            <tr>
              <th className="py-3.5 px-5 font-medium">Case</th>
              <th className="py-3.5 px-5 font-medium">Target</th>
              <th className="py-3.5 px-5 font-medium">Reason & Evidence</th>
              <th className="py-3.5 px-5 font-medium">Duration</th>
              <th className="py-3.5 px-5 font-medium text-right">Appeal</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.09]/60">
            {cases.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-zinc-400">
                  No cases match the current filter.
                </td>
              </tr>
            ) : (
              cases.map((c) => (
                <tr key={c.id} className="hover:bg-white/[0.09]/20">
                  <td className="py-3.5 px-5 font-mono text-xs whitespace-nowrap">
                    <span className="text-white">#{c.caseNumber}</span>
                    <span className="mx-1.5 text-zinc-600">·</span>
                    <span className="text-[#F87171]">{c.action}</span>
                  </td>
                  <td className="py-3.5 px-5">
                    <div className="text-sm text-white">{c.targetUser}</div>
                    <div className="text-xs text-zinc-500 font-mono">{c.targetId}</div>
                  </td>
                  <td className="py-3.5 px-5">
                    <div className="text-sm text-zinc-200">{c.reason}</div>
                    {c.evidence && (
                      <div className="text-xs text-zinc-400 mt-0.5">{c.evidence}</div>
                    )}
                  </td>
                  <td className="py-3.5 px-5 text-xs text-zinc-300 whitespace-nowrap">
                    {c.duration}
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    {c.appealStatus === 'open' ? (
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onUpdateAppeal(c.id, 'approved')}
                          className="text-xs text-white hover:underline cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onUpdateAppeal(c.id, 'rejected')}
                          className="text-xs text-red-400 hover:underline cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-xs text-zinc-500 capitalize">{c.appealStatus}</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
