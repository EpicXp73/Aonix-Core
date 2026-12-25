import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Check, Copy, Search, ShieldCheck, Menu, X } from 'lucide-react';
import {
  AonixBotLogo,
  AonixIcon,
  AONIX_ICON_CATALOG,
  type AonixIconName,
} from '../../packages/icons/src/AonixIcons.tsx';
import { PLANS, PLAN_ORDER, MODULE_CATALOG } from '../../packages/shared/src/plans.ts';
import type { PublicPage } from '../types/aonix.ts';

interface PublicSiteProps {
  page: PublicPage;
  onNavigate: (page: PublicPage) => void;
  onOpenConsole: () => void;
  onSignIn: () => Promise<void>;
  authError: string | null;
  authLoading: boolean;
  isSignedIn: boolean;
}

const HERO_IMG = '/src/assets/images/hero_aonix_shield_1798179106753.jpg';
const VAULT_IMG = '/src/assets/images/aonix_infrastructure_vault_1798179107021.jpg';
const OPERATOR_IMG = '/src/assets/images/aonix_operator_avatar_1798179109966.jpg';

const NAV_ITEMS: Array<{ id: PublicPage; label: string }> = [
  { id: 'features', label: 'Features' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'icons', label: 'Icons' },
  { id: 'docs', label: 'Docs' },
  { id: 'status', label: 'Status' },
];

export function PublicSite({
  page,
  onNavigate,
  onOpenConsole,
  onSignIn,
  authError,
  authLoading,
  isSignedIn,
}: PublicSiteProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navigate = (next: PublicPage) => {
    setMobileMenuOpen(false);
    onNavigate(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#050506] text-[#F4F4F5] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-white/[0.09]/70 bg-[#050506]/88 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#DC2626] rounded-sm"
            style={{ fontFamily: 'Outfit, system-ui, sans-serif' }}
          >
            AONIX CORE
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 ${
                  page === item.id
                    ? 'text-white border-b border-[#DC2626]'
                    : 'hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenConsole}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white aonix-btn-crimson rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isSignedIn ? 'Open Dashboard' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="md:hidden inline-flex items-center justify-center w-10 h-10 text-zinc-300 hover:text-white rounded-md aonix-hairline cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-white/[0.09]/70 bg-[#0D0D10] px-6 py-4 space-y-2">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className="block w-full text-left py-2.5 text-sm font-medium text-zinc-300 hover:text-white cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={onOpenConsole}
              className="mt-2 w-full py-2.5 text-sm font-medium text-white bg-[#DC2626] rounded-md cursor-pointer"
            >
              {isSignedIn ? 'Open Dashboard' : 'Sign In'}
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">
        {page === 'landing' && (
          <LandingView onNavigate={navigate} onOpenConsole={onOpenConsole} />
        )}
        {page === 'features' && <FeaturesView onOpenConsole={onOpenConsole} />}
        {page === 'pricing' && <PricingView onOpenConsole={onOpenConsole} />}
        {page === 'icons' && <IconsView />}
        {page === 'docs' && <DocsView />}
        {page === 'status' && <StatusView />}
        {page === 'login' && (
          <LoginView
            onSignIn={onSignIn}
            authError={authError}
            authLoading={authLoading}
            onNavigate={navigate}
          />
        )}
      </main>

      <footer className="border-t border-white/[0.09]/70 bg-[#050506]">
        <div className="max-w-7xl mx-auto px-6 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="space-y-2">
            <div className="text-base font-semibold text-white tracking-tight" style={{ fontFamily: 'Outfit, system-ui, sans-serif' }}>
              AONIX CORE
            </div>
            <p className="text-sm text-zinc-400">
              Intelligent Protection. Complete Control.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-zinc-400">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className="hover:text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={onOpenConsole}
              className="hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              Console
            </button>
          </div>
        </div>
        <div className="border-t border-white/[0.09]/50 py-5 px-6 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-500">
          <span>2026 AONIX CORE Security Ecosystem</span>
          <span>Least-privilege Discord architecture · Multi-tenant PostgreSQL isolation</span>
        </div>
      </footer>
    </div>
  );
}

function LandingView({
  onNavigate,
  onOpenConsole,
}: {
  onNavigate: (page: PublicPage) => void;
  onOpenConsole: () => void;
}) {
  const [sampleMessage, setSampleMessage] = useState(
    'Claim your free-nitro gift now at discorcl.example/reward',
  );
  const [scanResult, setScanResult] = useState<{ flagged: boolean; matches: string[] } | null>(null);
  const [scanning, setScanning] = useState(false);

  const runPhishingScan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sampleMessage.trim()) return;
    setScanning(true);
    try {
      const res = await fetch('/api/public/scan-sample', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: sampleMessage }),
      });
      const data = await res.json();
      setScanResult(data);
    } catch {
      setScanResult({ flagged: false, matches: [] });
    } finally {
      setScanning(false);
    }
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/[0.09]/70">
        <div className="absolute inset-0 bg-[#050506]">
          <img
            src={HERO_IMG}
            alt="Smoked obsidian glass security architecture"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#050506] via-[#050506]/82 to-[#050506]/35" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050506] via-transparent to-[#050506]/40" />
        </div>

        <div className="relative max-w-7xl mx-auto px-6 py-24 lg:py-32">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl space-y-6"
          >
            <div className="flex items-center gap-3">
              <AonixBotLogo className="w-11 h-11 rounded-xl" />
              <p className="text-sm font-medium text-[#F87171] tracking-wide">
                Zero-Nuke protection · 1-Click setup · Temp VC
              </p>
            </div>
            <h1 className="text-[clamp(2.4rem,4.5vw,3.9rem)] font-semibold leading-[1.08] tracking-tight text-white">
              Intelligent protection for Discord infrastructure.
            </h1>
            <p className="text-base lg:text-lg text-zinc-300 leading-relaxed max-w-xl">
              Contain anti-nuke bursts, throttle coordinated raids, isolate phishing payloads, and manage every server through strict guild-level PostgreSQL isolation with zero Unicode emoji dependencies.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onOpenConsole}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white aonix-btn-crimson rounded-md transition-colors cursor-pointer"
              >
                Open Security Console
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('features')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-zinc-200 hover:text-white transition-colors cursor-pointer"
              >
                Explore Capabilities
              </button>
            </div>
          </motion.div>

          {/* Quiet metric row below hero */}
          <div className="mt-16 pt-8 border-t border-white/[0.09]/70 grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div>
              <div className="text-2xl font-semibold text-white tabular-nums font-mono">5</div>
              <div className="mt-1 text-sm text-zinc-400">Active defense layers</div>
            </div>
            <div>
              <div className="text-2xl font-semibold text-white tabular-nums font-mono">22</div>
              <div className="mt-1 text-sm text-zinc-400">Dashboard management views</div>
            </div>
            <div>
              <div className="text-2xl font-semibold text-white tabular-nums font-mono">15</div>
              <div className="mt-1 text-sm text-zinc-400">Isolated PostgreSQL tables</div>
            </div>
            <div>
              <div className="text-2xl font-semibold text-white tabular-nums font-mono">24</div>
              <div className="mt-1 text-sm text-zinc-400">Original geometric SVG icons</div>
            </div>
          </div>
        </div>
      </section>

      {/* Asymmetric Bento Capabilities */}
      <section className="max-w-7xl mx-auto px-6 py-24">
        <div className="max-w-2xl mb-14 space-y-3">
          <h2 className="text-3xl font-semibold tracking-tight text-white">
            Core protection engineered for least privilege
          </h2>
          <p className="text-base text-zinc-400 leading-relaxed">
            AONIX CORE never executes destructive containment from a single unverified event. Signals are correlated inside sliding windows, evidence is retained, and safe rollbacks remain available.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 aonix-card rounded-xl p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <AonixIcon name="anti-nuke" className="w-7 h-7 text-[#F87171]" />
              <h3 className="text-xl font-semibold text-white">
                01. Multi-Signal Anti-Nuke Containment
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed max-w-xl">
                Tracks channel deletions, role edits, mass bans, mass kicks, webhook abuse, and dangerous permission escalations across configurable time windows. When correlated signals cross threshold, actors are quarantined while preserving full audit snapshots.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400 pt-4 border-t border-white/[0.09]/70">
              <span>Channel delete guards</span>
              <span aria-hidden="true">·</span>
              <span>Webhook burst limits</span>
              <span aria-hidden="true">·</span>
              <span>Safe metadata rollback</span>
            </div>
          </div>

          <div className="aonix-card rounded-xl p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <AonixIcon name="anti-raid" className="w-7 h-7 text-[#EF4444]" />
              <h3 className="text-xl font-semibold text-white">
                02. Anti-Raid Gate
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Monitors join velocity and account age thresholds. Activates temporary verification modes and lockdown rules automatically when spikes occur.
              </p>
            </div>
            <div className="text-xs text-zinc-400 pt-4 border-t border-white/[0.09]/70">
              Velocity limits · Auto verification
            </div>
          </div>

          <div className="aonix-card rounded-xl p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <AonixIcon name="anti-bot" className="w-7 h-7 text-[#F87171]" />
              <h3 className="text-xl font-semibold text-white">
                03. Verified Bot Whitelist
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Blocks unauthorized bot additions unless approved in the server whitelist. Alerts staff immediately on elevated permission requests.
              </p>
            </div>
            <div className="text-xs text-zinc-400 pt-4 border-t border-white/[0.09]/70">
              Snowflake ID allowlists · Permission audit
            </div>
          </div>

          <div className="md:col-span-2 aonix-card rounded-xl p-8 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <AonixIcon name="anti-phishing" className="w-7 h-7 text-[#EF4444]" />
                <h3 className="text-xl font-semibold text-white">
                  04. Live Phishing & Scam Message Check
                </h3>
                <p className="text-sm text-zinc-400">
                  Test the real backend heuristic filter powered by the AONIX security engine.
                </p>
              </div>
            </div>
            <form onSubmit={runPhishingScan} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={sampleMessage}
                onChange={(e) => setSampleMessage(e.target.value)}
                aria-label="Message sample to scan"
                className="flex-1 px-4 py-2.5 text-sm bg-[#050506] text-white aonix-hairline rounded-md focus:outline-none focus:border-[#DC2626]"
                placeholder="Paste a suspicious link or message sample..."
              />
              <button
                type="submit"
                disabled={scanning}
                className="px-5 py-2.5 text-sm font-medium text-white aonix-btn-crimson disabled:opacity-60 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {scanning ? 'Scanning...' : 'Run Check'}
              </button>
            </form>
            {scanResult && (
              <div
                className={`p-4 rounded-md text-sm flex items-start gap-3 ${
                  scanResult.flagged
                    ? 'bg-red-950/35 border border-red-500/30 text-red-200'
                    : 'bg-white/[0.04] border border-white/20 text-zinc-100'
                }`}
              >
                <AonixIcon
                  name={scanResult.flagged ? 'status-critical' : 'status-nominal'}
                  className="w-5 h-5 shrink-0 mt-0.5"
                />
                <div>
                  <div className="font-medium">
                    {scanResult.flagged
                      ? 'Flagged as suspected phishing lure'
                      : 'No known phishing signatures matched'}
                  </div>
                  {scanResult.matches.length > 0 && (
                    <div className="text-xs opacity-85 mt-1 font-mono">
                      Matched patterns: {scanResult.matches.join(', ')}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Multi-Tenant Architecture Split */}
      <section className="border-y border-white/[0.09]/70 bg-[#08080A]">
        <div className="max-w-7xl mx-auto px-6 py-24 grid grid-cols-1 lg:grid-cols-2 gap-12 items-stretch">
          <div className="rounded-xl overflow-hidden aonix-hairline bg-[#0D0D10] min-h-[320px]">
            <img
              src={VAULT_IMG}
              alt="Enterprise server rack vault"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex flex-col justify-center space-y-6">
            <p className="text-sm font-medium text-[#F87171]">Strict server isolation</p>
            <h2 className="text-3xl font-semibold tracking-tight text-white">
              Every server runs in its own isolated tenant boundary
            </h2>
            <p className="text-base text-zinc-400 leading-relaxed">
              Every security policy, moderation case, branding theme, audit log, and subscription entitlement is keyed by Discord guild ID on the backend. Changing thresholds or banners in one community never leaks into another.
            </p>
            <div className="space-y-3 pt-2 text-sm text-zinc-300">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#F87171] shrink-0 mt-0.5" />
                <span>Backend authorization verifies guild membership on every protected route.</span>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#F87171] shrink-0 mt-0.5" />
                <span>Custom SVG icon system uses Discord-compatible label fallbacks instead of Unicode emojis.</span>
              </div>
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#F87171] shrink-0 mt-0.5" />
                <span>Sensitive configuration fields support AES-256-GCM encryption at rest.</span>
              </div>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('icons')}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#F87171] hover:text-white transition-colors cursor-pointer"
              >
                Inspect custom SVG icon library
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Proof / Testimonial */}
      <section className="max-w-7xl mx-auto px-6 py-24">
        <div className="aonix-card rounded-xl p-8 lg:p-12 flex flex-col md:flex-row items-start md:items-center gap-8">
          <img
            src={OPERATOR_IMG}
            alt="Elena Vance, Head of Community Security"
            referrerPolicy="no-referrer"
            className="w-20 h-20 rounded-full object-cover shrink-0 aonix-hairline"
          />
          <div className="space-y-4">
            <blockquote className="text-lg lg:text-xl text-white leading-relaxed font-normal max-w-3xl">
              "Replacing three separate moderation bots with AONIX CORE eliminated cross-server permission drift and cut phishing incident response from twelve minutes to automated containment under two seconds."
            </blockquote>
            <div className="text-sm text-zinc-400">
              <span className="text-white font-medium">Elena Vance</span>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>Head of Community Security, Sentinel Engineering Guild (14,820 members)</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function FeaturesView({ onOpenConsole }: { onOpenConsole: () => void }) {
  const [category, setCategory] = useState('All');
  const categories = ['All', 'Security', 'Engagement', 'Onboarding', 'Operations', 'Automation', 'Utilities'];

  const filtered =
    category === 'All'
      ? MODULE_CATALOG
      : MODULE_CATALOG.filter((m) => m.category === category);

  return (
    <section className="max-w-7xl mx-auto px-6 py-16 space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-2xl space-y-3">
          <h1 className="text-4xl font-semibold tracking-tight text-white">
            Modular protection and server automation
          </h1>
          <p className="text-base text-zinc-400">
            Enable only the capabilities each guild needs. Every module enforces strict per-server configuration and permission boundaries.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenConsole}
          className="px-5 py-2.5 text-sm font-medium text-white aonix-btn-crimson rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Configure Modules
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0D0D10] aonix-hairline rounded-lg w-fit">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              category === cat
                ? 'bg-[#DC2626] text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((mod) => (
          <div
            key={mod.key}
            className="aonix-card rounded-xl p-6 space-y-3 flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="text-xs text-[#F87171] font-medium">{mod.category}</div>
              <h3 className="text-lg font-semibold text-white">{mod.name}</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">{mod.description}</p>
            </div>
            <div className="pt-4 border-t border-white/[0.09]/60 text-xs text-zinc-500 font-mono">
              Module key: {mod.key}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function PricingView({ onOpenConsole }: { onOpenConsole: () => void }) {
  const [cycle, setCycle] = useState<'monthly' | 'annual'>('monthly');

  return (
    <section className="max-w-7xl mx-auto px-6 py-16 space-y-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-2xl space-y-3">
          <h1 className="text-4xl font-semibold tracking-tight text-white">
            Per-server subscription plans
          </h1>
          <p className="text-base text-zinc-400">
            License tiers apply independently to each Discord guild with backend entitlement validation and signed webhook billing support.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#0D0D10] aonix-hairline rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setCycle('monthly')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              cycle === 'monthly' ? 'bg-[#DC2626] text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setCycle('annual')}
            className={`px-4 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              cycle === 'annual' ? 'bg-[#DC2626] text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Annual (20% off)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
        {PLAN_ORDER.map((id) => {
          const plan = PLANS[id];
          const price =
            cycle === 'annual'
              ? Math.round(plan.annualPriceCents / 12)
              : plan.monthlyPriceCents;
          const highlighted = id === 'PREMIUM';
          return (
            <div
              key={id}
              className={`rounded-xl p-7 flex flex-col justify-between gap-6 ${
                highlighted
                  ? 'bg-[#141418] border border-[#DC2626]'
                  : 'bg-[#0D0D10] aonix-hairline'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-white">{plan.name}</h2>
                  {highlighted && (
                    <span className="text-xs font-medium text-[#F87171]">Recommended</span>
                  )}
                </div>
                <p className="text-xs text-zinc-400 min-h-[32px]">{plan.audience}</p>
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-semibold text-white tabular-nums font-mono">
                    ${(price / 100).toFixed(0)}
                  </span>
                  <span className="text-sm text-zinc-400">/server/mo</span>
                </div>
                <div className="pt-4 border-t border-white/[0.09]/70 space-y-2.5 text-sm text-zinc-300">
                  {plan.features.map((feat) => (
                    <div key={feat} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-[#F87171] shrink-0 mt-0.5" />
                      <span className="leading-snug">{feat}</span>
                    </div>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenConsole}
                className={`w-full py-2.5 text-sm font-medium rounded-md transition-colors cursor-pointer ${
                  highlighted
                    ? 'aonix-btn-crimson text-white'
                    : 'bg-white/[0.09] hover:bg-zinc-700 text-white'
                }`}
              >
                Manage in Console
              </button>
            </div>
          );
        })}
      </div>

      {/* Concrete Comparison Matrix */}
      <div className="aonix-card rounded-xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-white/[0.09] text-zinc-400">
            <tr>
              <th className="py-4 px-6 font-medium">Resource Limit</th>
              {PLAN_ORDER.map((id) => (
                <th key={id} className="py-4 px-6 font-medium text-right">
                  {PLANS[id].name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.09]/60 tabular-nums font-mono text-zinc-300">
            <tr>
              <td className="py-3.5 px-6 font-sans text-zinc-300">Dashboard Administrators</td>
              {PLAN_ORDER.map((id) => (
                <td key={id} className="py-3.5 px-6 text-right">{PLANS[id].maxAdmins}</td>
              ))}
            </tr>
            <tr>
              <td className="py-3.5 px-6 font-sans text-zinc-300">Audit Log Retention</td>
              {PLAN_ORDER.map((id) => (
                <td key={id} className="py-3.5 px-6 text-right">{PLANS[id].auditRetentionDays} days</td>
              ))}
            </tr>
            <tr>
              <td className="py-3.5 px-6 font-sans text-zinc-300">Whitelisted Bots</td>
              {PLAN_ORDER.map((id) => (
                <td key={id} className="py-3.5 px-6 text-right">{PLANS[id].maxWhitelistedBots}</td>
              ))}
            </tr>
            <tr>
              <td className="py-3.5 px-6 font-sans text-zinc-300">Custom Commands</td>
              {PLAN_ORDER.map((id) => (
                <td key={id} className="py-3.5 px-6 text-right">{PLANS[id].maxCustomCommands}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}

function IconsView() {
  const [filter, setFilter] = useState('All');
  const [query, setQuery] = useState('');
  const [variant, setVariant] = useState<'geometric' | 'outlined' | 'solid'>('geometric');
  const [copied, setCopied] = useState<string | null>(null);

  const cats = ['All', 'Brand', 'Security', 'Moderation', 'Audio', 'Platform', 'Status'];
  const items = AONIX_ICON_CATALOG.filter((item) => {
    const matchCat = filter === 'All' || item.category === filter;
    const matchQ =
      item.label.toLowerCase().includes(query.toLowerCase()) ||
      item.discordFallback.toLowerCase().includes(query.toLowerCase());
    return matchCat && matchQ;
  });

  const handleCopy = (name: AonixIconName, fallback: string) => {
    navigator.clipboard?.writeText(fallback).catch(() => {});
    setCopied(name);
    setTimeout(() => setCopied(null), 1600);
  };

  return (
    <section className="max-w-7xl mx-auto px-6 py-16 space-y-10">
      <div className="max-w-3xl space-y-3">
        <h1 className="text-4xl font-semibold tracking-tight text-white">
          AONIX Custom SVG Icon System
        </h1>
        <p className="text-base text-zinc-400 leading-relaxed">
          Every interface symbol uses original vector geometry instead of Unicode keyboard emojis. Because Discord restricts native custom emojis per guild, bot responses use clean text label fallbacks paired with dashboard-hosted graphical embed banners.
        </p>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0D0D10] aonix-hairline rounded-lg w-fit">
          {cats.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setFilter(c)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                filter === c ? 'bg-[#DC2626] text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search icons..."
              className="pl-9 pr-3 py-2 text-sm bg-[#0D0D10] text-white aonix-hairline rounded-md focus:outline-none focus:border-[#DC2626]"
            />
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#0D0D10] aonix-hairline rounded-lg">
            {(['geometric', 'outlined', 'solid'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setVariant(v)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                  variant === v ? 'bg-white/[0.09] text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {items.map((item) => (
          <div
            key={item.name}
            className="aonix-card rounded-xl p-5 flex flex-col justify-between gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="w-11 h-11 rounded-lg bg-[#050506] aonix-hairline flex items-center justify-center text-[#F87171]">
                <AonixIcon name={item.name} variant={variant} className="w-6 h-6" />
              </div>
              <button
                type="button"
                onClick={() => handleCopy(item.name, item.discordFallback)}
                className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white cursor-pointer"
              >
                {copied === item.name ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-white" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Label
                  </>
                )}
              </button>
            </div>
            <div>
              <div className="text-sm font-semibold text-white">{item.label}</div>
              <div className="text-xs text-zinc-400 mt-1">{item.description}</div>
              <div className="mt-3 pt-3 border-t border-white/[0.09]/60 flex items-center justify-between text-xs">
                <span className="text-zinc-500">{item.category}</span>
                <span className="font-mono text-[#F87171]">{item.discordFallback}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function DocsView() {
  const sections = [
    {
      title: '1. System Architecture',
      body: 'AONIX CORE separates responsibilities into modular layers: the Discord.js v14 event runtime (/apps/bot), the Express REST & WebSocket API (server.ts), the shared entitlements package (/packages/shared), the security evaluation engine (/packages/security), the geometric SVG icon library (/packages/icons), and PostgreSQL storage managed via Drizzle ORM (src/db/schema.ts).',
    },
    {
      title: '2. Multi-Tenant Guild Isolation',
      body: 'Every database record scoped to a Discord community carries a guild_id column. Protected API routes verify both a valid Firebase ID token and guild membership before reading or mutating policies, cases, audit logs, music queues, branding presets, or subscription tiers.',
    },
    {
      title: '3. Least-Privilege Discord Bot Permissions',
      body: 'Never grant blanket Administrator permissions unless explicitly required by a recovery workflow. Recommended permissions are View Audit Log, Manage Roles (positioned below your owner role), Manage Channels, Moderate Members, Kick/Ban Members, Manage Webhooks, and Send Messages/Embeds.',
    },
    {
      title: '4. Discord Emoji Compatibility Policy',
      body: 'External SVG images cannot act as native inline Discord emojis. AONIX CORE hosts crisp vector icons in the dashboard, attaches branded embed assets via CDN, and uses structured ASCII label prefixes ([SHIELD], [LOCKDOWN], [CASE], [AUDIO]) inside bot messages so communities never need to upload emoji packs.',
    },
    {
      title: '5. Environment & Secret Management',
      body: 'Never commit bot tokens, OAuth client secrets, encryption keys, or payment webhook secrets. Configure all credentials via environment variables listed in .env.example. Outbound webhooks validate HMAC-SHA256 signatures and return 503 if unconfigured.',
    },
  ];

  return (
    <section className="max-w-4xl mx-auto px-6 py-16 space-y-10">
      <div className="space-y-3">
        <h1 className="text-4xl font-semibold tracking-tight text-white">
          Documentation & Architecture Guide
        </h1>
        <p className="text-base text-zinc-400">
          Reference guidelines for deploying, operating, and troubleshooting AONIX CORE.
        </p>
      </div>
      <div className="divide-y divide-white/[0.09]/80 border-y border-white/[0.09]/80">
        {sections.map((s) => (
          <div key={s.title} className="py-8 space-y-2.5">
            <h2 className="text-xl font-semibold text-white">{s.title}</h2>
            <p className="text-sm text-zinc-300 leading-relaxed">{s.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function StatusView() {
  const [data, setData] = useState<{
    overall: string;
    components: Array<{ name: string; status: string; detail: string }>;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/status')
      .then((r) => r.json())
      .then((d) => setData(d))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="max-w-4xl mx-auto px-6 py-16 space-y-10">
      <div className="space-y-3">
        <h1 className="text-4xl font-semibold tracking-tight text-white">Service Status</h1>
        <p className="text-base text-zinc-400">
          Live health overview across AONIX CORE backend components.
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-16 rounded-lg bg-[#0D0D10] animate-pulse" />
          ))}
        </div>
      ) : data ? (
        <div className="aonix-card rounded-xl divide-y divide-white/[0.09]/70">
          {data.components.map((comp) => (
            <div key={comp.name} className="p-5 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-white">{comp.name}</div>
                <div className="text-xs text-zinc-400 mt-0.5">{comp.detail}</div>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-white shrink-0">
                <AonixIcon name="status-nominal" className="w-4 h-4" />
                <span className="capitalize">{comp.status}</span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="aonix-card rounded-xl p-6 text-sm text-red-300">
          Unable to reach status endpoint. Verify the server is running.
        </div>
      )}
    </section>
  );
}

function LoginView({
  onSignIn,
  authError,
  authLoading,
  onNavigate,
}: {
  onSignIn: () => Promise<void>;
  authError: string | null;
  authLoading: boolean;
  onNavigate: (page: PublicPage) => void;
}) {
  return (
    <section className="max-w-md mx-auto px-6 py-24">
      <div className="aonix-card rounded-xl p-8 space-y-6">
        <div className="space-y-3">
          <AonixBotLogo className="w-14 h-14 rounded-xl" />
          <h1 className="text-2xl font-semibold text-white">Sign in to AONIX CORE</h1>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Authenticate to access your isolated multi-server security console, PostgreSQL audit records, and live monitoring workspace.
          </p>
        </div>

        {authError && (
          <div className="p-3.5 rounded-md bg-red-950/35 border border-red-500/30 text-xs text-red-200">
            {authError}
          </div>
        )}

        <button
          type="button"
          onClick={onSignIn}
          disabled={authLoading}
          className="w-full py-3 px-4 text-sm font-medium text-white aonix-btn-crimson disabled:opacity-60 rounded-md transition-colors cursor-pointer"
        >
          {authLoading ? 'Signing in...' : 'Continue with Google'}
        </button>

        <div className="pt-4 border-t border-white/[0.09]/70 text-xs text-zinc-400 flex items-center justify-between">
          <span>Session tokens verified server-side</span>
          <button
            type="button"
            onClick={() => onNavigate('docs')}
            className="text-[#F87171] hover:text-white cursor-pointer"
          >
            Security Docs
          </button>
        </div>
      </div>
    </section>
  );
}
