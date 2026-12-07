import { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle,
  Code2,
  Database,
  Globe,
  LineChart,
  Mail,
  Search,
  Users,
} from "lucide-react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

// Refresh the live stats once a day.
export const revalidate = 86400;

// ---- Edit these by hand ---------------------------------------------------
// Asking price shown on the page. Leave null to show "Open to offers".
const ASKING_PRICE: string | null = null;

const CONTACT_EMAIL = "tim@golfsimmap.com";

// Google Search Console numbers. Update with a fresh export before sharing the page.
const SEARCH_TRAFFIC = {
  asOf: "Dec 4, 2026",
  impressions: "1.04M",
  clicks: "3,876",
  sinceLabel: "since Feb 2026",
  recentClicks: "357",
  recentGrowth: "+43%",
};

const LAUNCHED = "February 2026";
// ---------------------------------------------------------------------------

export const metadata: Metadata = {
  title: "GolfSimMap Is For Sale",
  description:
    "Acquire GolfSimMap: a US indoor golf simulator directory with thousands of venue listings, an owner network and organic search traffic.",
  alternates: { canonical: "https://golfsimmap.com/for-sale" },
  robots: { index: false, follow: true },
};

async function count(
  query: PromiseLike<{ count: number | null }>
): Promise<number | null> {
  try {
    const { count } = await query;
    return count ?? null;
  } catch {
    return null;
  }
}

// Supabase returns at most 1,000 rows per request, so page through venues and
// count unique states and cities ourselves.
async function placeCounts(): Promise<{ states: number | null; cities: number | null }> {
  try {
    const states = new Set<string>();
    const cities = new Set<string>();
    const pageSize = 1000;
    for (let from = 0; from < 50000; from += pageSize) {
      const { data, error } = await supabase
        .from("venues")
        .select("city, state")
        .eq("status", "active")
        .order("id", { ascending: true })
        .range(from, from + pageSize - 1);
      if (error) return { states: null, cities: null };
      for (const v of data ?? []) {
        const state = String(v.state ?? "").trim().toUpperCase();
        const city = String(v.city ?? "").trim().toLowerCase();
        if (state) states.add(state);
        if (state && city) cities.add(`${state}|${city}`);
      }
      if (!data || data.length < pageSize) break;
    }
    return { states: states.size, cities: cities.size };
  } catch {
    return { states: null, cities: null };
  }
}

async function getStats() {
  const [venues, claimed, ownerAccounts, ownerSubmitted, withHardware, blogPosts, places] =
    await Promise.all([
      count(
        supabase.from("venues").select("id", { count: "exact", head: true }).eq("status", "active")
      ),
      count(
        supabase
          .from("venues")
          .select("id", { count: "exact", head: true })
          .eq("status", "active")
          .eq("claimed", true)
      ),
      count(
        supabase
          .from("users")
          .select("id", { count: "exact", head: true })
          .eq("role", "business_owner")
      ),
      count(
        supabase
          .from("venues")
          .select("id", { count: "exact", head: true })
          .eq("status", "active")
          .eq("dataSource", "owner_submitted")
      ),
      count(
        supabase
          .from("venues")
          .select("id", { count: "exact", head: true })
          .eq("status", "active")
          .neq("launchMonitorType", "unknown")
      ),
      count(
        // blog_posts isn't in the generated Database types (lib/blog.ts uses an untyped client too).
        (supabase as unknown as SupabaseClient)
          .from("blog_posts")
          .select("id", { count: "exact", head: true })
          .eq("is_published", true)
      ),
      placeCounts(),
    ]);

  const { states, cities } = places;
  return { venues, claimed, ownerAccounts, ownerSubmitted, withHardware, blogPosts, states, cities };
}

function fmt(n: number | null) {
  return n === null ? "—" : n.toLocaleString("en-US");
}

const mailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Acquiring GolfSimMap")}`;

export default async function ForSalePage() {
  const s = await getStats();

  const liveStats = [
    { value: fmt(s.venues), label: "Venue listings" },
    { value: fmt(s.states), label: "States covered" },
    { value: fmt(s.cities), label: "Cities" },
    { value: fmt(s.ownerAccounts), label: "Business owner accounts" },
    { value: fmt(s.claimed), label: "Listings claimed by owners" },
    { value: fmt(s.ownerSubmitted), label: "Venues submitted by owners" },
  ];

  const included = [
    {
      icon: Globe,
      title: "Domain and live site",
      body: "golfsimmap.com and the running site, including every state, city, venue and category page.",
    },
    {
      icon: Database,
      title: "Venue database",
      body: `${fmt(s.venues)} active venues with hardware, pricing, hours, amenities and FAQs. ${fmt(
        s.withHardware
      )} listings include launch monitor data.`,
    },
    {
      icon: Users,
      title: "Owner network",
      body: `${fmt(s.ownerAccounts)} venue owner accounts, with claim, submit and dashboard flows. Owners email in with updates every week.`,
    },
    {
      icon: Code2,
      title: "Full codebase",
      body: "Next.js, TypeScript, Supabase and Tailwind, with admin tools for claims, submissions and corrections.",
    },
    {
      icon: LineChart,
      title: "Monetization-ready",
      body: "Passed Google AdSense review (ads ran May to December 2026, now off for a cleaner site). A $29/month featured listing is built and owners have already asked about it.",
    },
    {
      icon: Search,
      title: "Content and SEO",
      body: `${fmt(s.blogPosts)} published guides plus thousands of programmatic location and category pages.`,
    },
  ];

  const opportunities = [
    "Sell featured placements to venues. The ranking and badge logic already exists in the code.",
    "Partner with software and hardware companies selling to golf sim venues. Several have already reached out.",
    "Add affiliate links for home simulator equipment alongside the buying guides.",
    "Charge venues for booking referrals. Golfers already click through to book bays.",
  ];

  const steps = [
    "Email with a short intro and what you'd like to do with the site.",
    "Quick call, plus read-only access to Search Console and the admin panel.",
    "Agree on price and pay through escrow.",
    "Transfer of the domain, GitHub repo, hosting, database and mailbox, with help during the handover.",
  ];

  return (
    <div className="min-h-screen bg-deep-black py-12">
      <div className="absolute inset-0 scorecard-grid opacity-20" />

      <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-10 text-center md:text-left">
          <div className="flex items-center justify-center md:justify-start gap-3 mb-4">
            <div className="w-8 h-px bg-masters-green" />
            <span className="text-masters-green text-xs font-mono uppercase tracking-widest">
              Acquisition
            </span>
          </div>
          <h1 className="text-cream text-3xl md:text-4xl mb-4">GolfSimMap is for sale</h1>
          <p className="text-muted text-lg max-w-2xl">
            The US directory for indoor golf simulators: thousands of venue pages ranking on Google,
            venue owners signing up every week, and a monetization path that&apos;s already built.
            Launched {LAUNCHED} and run by one person, so it&apos;s ready for an owner with more time
            to grow it.
          </p>

          <div className="mt-6 flex flex-col sm:flex-row items-center gap-4 justify-center md:justify-start">
            <a href={mailto} className="btn-primary">
              <Mail className="w-4 h-4" />
              Get in touch
            </a>
            <span className="stat-cell text-cream font-mono text-sm">
              {ASKING_PRICE ? `Asking ${ASKING_PRICE}` : "Open to offers"}
            </span>
          </div>
        </div>

        {/* Live stats */}
        <section className="mb-12">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-px bg-masters-green" />
              <h2 className="text-cream text-lg">Live numbers</h2>
            </div>
            <span className="text-xs text-muted font-mono">Updated daily from the database</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {liveStats.map((stat) => (
              <div key={stat.label} className="stat-cell text-center">
                <span className="block text-2xl md:text-3xl font-mono font-bold text-cream">
                  {stat.value}
                </span>
                <span className="text-xs text-muted uppercase tracking-wider">{stat.label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Search traffic */}
        <section className="mb-12 border border-default bg-charcoal p-6 md:p-8">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <h2 className="text-cream text-xl mb-1">Organic search</h2>
              <p className="text-muted text-sm">Google Search Console, as of {SEARCH_TRAFFIC.asOf}</p>
            </div>
            <Search className="w-6 h-6 text-masters-green shrink-0" />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <span className="block text-2xl font-mono font-bold text-cream">
                {SEARCH_TRAFFIC.impressions}
              </span>
              <span className="text-xs text-muted">Impressions {SEARCH_TRAFFIC.sinceLabel}</span>
            </div>
            <div>
              <span className="block text-2xl font-mono font-bold text-cream">
                {SEARCH_TRAFFIC.clicks}
              </span>
              <span className="text-xs text-muted">Clicks {SEARCH_TRAFFIC.sinceLabel}</span>
            </div>
            <div>
              <span className="block text-2xl font-mono font-bold text-cream">
                {SEARCH_TRAFFIC.recentClicks}
              </span>
              <span className="text-xs text-muted">Clicks, latest 28 days</span>
            </div>
            <div>
              <span className="block text-2xl font-mono font-bold text-masters-green">
                {SEARCH_TRAFFIC.recentGrowth}
              </span>
              <span className="text-xs text-muted">vs the previous 28 days</span>
            </div>
          </div>
        </section>

        {/* What's included */}
        <section className="mb-12">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-8 h-px bg-masters-green" />
            <h2 className="text-cream text-lg">What&apos;s included</h2>
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            {included.map(({ icon: Icon, title, body }) => (
              <div key={title} className="border border-default bg-charcoal p-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 border border-masters-green/50 flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5 text-masters-green" />
                  </div>
                  <h3 className="text-cream">{title}</h3>
                </div>
                <p className="text-muted text-sm">{body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Honest status */}
        <section className="mb-12 border border-default bg-charcoal p-6 md:p-8">
          <h2 className="text-cream text-xl mb-4">Where it stands</h2>
          <ul className="space-y-3 text-muted text-sm">
            <li className="flex items-start gap-3">
              <CheckCircle className="w-4 h-4 text-masters-green mt-0.5 shrink-0" />
              <span>
                No meaningful revenue yet. AdSense earned a small amount and has been switched off,
                and the featured listing product is ready but hasn&apos;t been sold. The upside is
                in the traffic, the venue data and the owners who already reach out.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle className="w-4 h-4 text-masters-green mt-0.5 shrink-0" />
              <span>
                Run by one person with no staff. The ongoing work is answering owner emails and
                approving claims and submissions.
              </span>
            </li>
          </ul>
        </section>

        {/* Opportunities */}
        <section className="mb-12">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-8 h-px bg-masters-green" />
            <h2 className="text-cream text-lg">Room to grow</h2>
          </div>
          <ul className="space-y-3 text-muted">
            {opportunities.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <ArrowRight className="w-4 h-4 text-masters-green mt-1 shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Process */}
        <section className="mb-12">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-8 h-px bg-masters-green" />
            <h2 className="text-cream text-lg">How it works</h2>
          </div>
          <ol className="space-y-3">
            {steps.map((step, i) => (
              <li key={step} className="flex items-start gap-4">
                <span className="w-7 h-7 border border-masters-green/50 flex items-center justify-center text-masters-green font-mono text-sm shrink-0">
                  {i + 1}
                </span>
                <span className="text-muted pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* CTA */}
        <section className="border border-masters-green/30 bg-masters-green/5 p-6 md:p-8 text-center">
          <span className="text-masters-green text-xs font-mono uppercase tracking-widest">
            Interested?
          </span>
          <h2 className="text-cream text-xl mt-3 mb-2">Let&apos;s talk</h2>
          <p className="text-muted mb-6">
            Email {CONTACT_EMAIL} with a little about you and I&apos;ll send the full details.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a href={mailto} className="btn-primary">
              <Mail className="w-4 h-4" />
              Get in touch
            </a>
            <Link href="/about" className="btn-outline">
              About GolfSimMap
            </Link>
          </div>
          <p className="text-xs text-muted mt-6">
            Looking for a golf simulator instead?{" "}
            <Link href="/search" className="text-masters-green hover:underline">
              Search venues
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}
