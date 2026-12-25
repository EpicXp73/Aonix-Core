import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { PLANS, PLAN_ORDER, type PlanTier } from '../../../packages/shared/src/plans.ts';
import { AonixIcon } from '../../../packages/icons/src/AonixIcons.tsx';
import type { GuildSnapshot } from '../../types/aonix.ts';

interface PremiumPanelProps {
  snapshot: GuildSnapshot;
  onUpdateSubscription: (payload: {
    plan?: PlanTier;
    billingCycle?: 'monthly' | 'annual';
    cancelAtPeriodEnd?: boolean;
  }) => Promise<void>;
  busy: boolean;
}

export function PremiumPanel({
  snapshot,
  onUpdateSubscription,
  busy,
}: PremiumPanelProps) {
  const sub = snapshot.subscription;
  const [cycle, setCycle] = useState<'monthly' | 'annual'>(sub?.billingCycle ?? 'monthly');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <AonixIcon name="premium" className="w-5 h-5 text-[#F87171]" />
            <h1 className="text-2xl font-semibold text-white">Subscription & Entitlements</h1>
          </div>
          <p className="text-sm text-zinc-400">
            License and billing controls scoped exclusively to {snapshot.guild.name}.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#0D0D10] aonix-hairline rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setCycle('monthly')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              cycle === 'monthly' ? 'bg-[#DC2626] text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setCycle('annual')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              cycle === 'annual' ? 'bg-[#DC2626] text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Annual
          </button>
        </div>
      </div>

      {/* Current License Summary */}
      <div className="aonix-card rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs text-zinc-400">Active License</div>
          <div className="text-xl font-semibold text-white">
            {sub.plan} Plan ·{' '}
            <span className="text-sm font-normal text-zinc-300 capitalize">{sub.status}</span>
          </div>
          <div className="text-xs font-mono text-zinc-500">
            Fingerprint: {sub.licenseKeyFingerprint || 'UNASSIGNED'} · Cycle: {sub.billingCycle}
          </div>
        </div>
        {sub.plan !== 'FREE' && !sub.cancelAtPeriodEnd && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onUpdateSubscription({ cancelAtPeriodEnd: true })}
            className="px-4 py-2 text-xs font-medium text-red-300 border border-red-500/35 hover:bg-red-950/30 rounded-md cursor-pointer"
          >
            Schedule Cancellation
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {PLAN_ORDER.map((id) => {
          const def = PLANS[id];
          const isCurrent = sub.plan === id;
          const price = cycle === 'annual' ? Math.round(def.annualPriceCents / 12) : def.monthlyPriceCents;
          return (
            <div
              key={id}
              className={`rounded-xl p-6 flex flex-col justify-between gap-5 ${
                isCurrent ? 'bg-[#141418] border border-[#DC2626]' : 'bg-[#0D0D10] aonix-hairline'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-white">{def.name}</h2>
                  {isCurrent && <span className="text-xs text-[#F87171] font-medium">Current</span>}
                </div>
                <div className="text-2xl font-semibold text-white font-mono tabular-nums">
                  ${(price / 100).toFixed(0)}
                  <span className="text-xs text-zinc-400 font-sans font-normal">/mo</span>
                </div>
                <div className="space-y-2 text-xs text-zinc-300 pt-2 border-t border-white/[0.09]/60">
                  {def.features.slice(0, 4).map((f) => (
                    <div key={f} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-[#F87171] shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
              <button
                type="button"
                disabled={busy || isCurrent}
                onClick={() => onUpdateSubscription({ plan: id, billingCycle: cycle, cancelAtPeriodEnd: false })}
                className={`w-full py-2 text-xs font-medium rounded-md cursor-pointer disabled:opacity-50 ${
                  isCurrent
                    ? 'bg-white/[0.09] text-zinc-400'
                    : 'aonix-btn-crimson text-white'
                }`}
              >
                {isCurrent ? 'Active Plan' : `Switch to ${def.name}`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Billing History */}
      <div className="aonix-card rounded-xl overflow-x-auto">
        <div className="px-6 py-4 border-b border-white/[0.09]/70">
          <h3 className="text-base font-semibold text-white">Billing History</h3>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/[0.09] text-xs text-zinc-400">
            <tr>
              <th className="py-3 px-6 font-medium">Invoice</th>
              <th className="py-3 px-6 font-medium">Plan</th>
              <th className="py-3 px-6 font-medium text-right">Amount</th>
              <th className="py-3 px-6 font-medium text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.09]/60 font-mono text-xs">
            {snapshot.billingHistory.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-6 text-center text-zinc-400 font-sans">
                  No invoices recorded for this server yet.
                </td>
              </tr>
            ) : (
              snapshot.billingHistory.map((inv) => (
                <tr key={inv.id}>
                  <td className="py-3 px-6 text-white">{inv.invoiceNumber}</td>
                  <td className="py-3 px-6 text-zinc-300">{inv.plan}</td>
                  <td className="py-3 px-6 text-right tabular-nums text-zinc-200">
                    ${(inv.amountCents / 100).toFixed(2)}
                  </td>
                  <td className="py-3 px-6 text-right text-white capitalize">{inv.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
