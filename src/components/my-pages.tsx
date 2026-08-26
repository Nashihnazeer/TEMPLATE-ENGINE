"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { deleteSite, getSites, type LandingSite } from "@/lib/site-store";

export function MyPages() {
  const [sites, setSites] = useState<LandingSite[]>([]);
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try { setLoading(true); setSites(await getSites()); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "Could not load webpages."); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);

  const remove = async (site: LandingSite) => {
    if (!window.confirm(`Delete “${site.name}”? This cannot be undone.`)) return;
    try { await deleteSite(site.id); await load(); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "Could not delete webpage."); }
  };

  return <main className="min-h-screen bg-[#F4F5F1] px-4 py-8 text-[#1C2922] sm:px-8">
    <div className="mx-auto max-w-6xl">
      <header className="flex flex-wrap items-center justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#D95B3E]">FitCanvas</p><h1 className="mt-1 text-3xl font-bold">My webpages</h1><p className="mt-2 text-sm opacity-60">Create, preview, edit, or remove your landing pages.</p></div><Link href="/" className="inline-flex min-h-[48px] items-center rounded-full bg-[#D95B3E] px-5 text-sm font-bold text-white">Create new webpage</Link></header>
      {loading ? <p className="mt-12 text-sm opacity-60">Loading webpages…</p> : error ? <div role="alert" className="mt-10 rounded-2xl bg-red-700 p-5 text-sm font-medium text-white">{error}</div> : sites.length === 0 ? <div className="mt-10 rounded-3xl border border-dashed border-black/15 bg-white p-12 text-center"><h2 className="text-xl font-bold">No webpages yet</h2><p className="mt-2 text-sm opacity-60">Build your first landing page and it will appear here.</p><Link href="/" className="mt-6 inline-flex min-h-[48px] items-center rounded-full bg-[#1C2922] px-5 text-sm font-bold text-white">Open builder</Link></div> : <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{sites.map((site) => <article key={site.id} className="rounded-3xl bg-white p-6 shadow-sm"><div className="aspect-video rounded-2xl bg-gradient-to-br from-[#C3D1BA] via-[#F8F7F2] to-[#E15D3F]" /><h2 className="mt-5 truncate text-xl font-bold">{site.name}</h2><p className="mt-1 truncate text-sm opacity-55">/sites/{site.id}</p><p className="mt-3 text-xs opacity-50">Updated {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(site.updatedAt))}</p><div className="mt-6 grid grid-cols-3 gap-2"><Link href={`/sites/${site.id}`} className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-[#1C2922] px-3 text-sm font-bold text-white">View</Link><Link href={`/sites/${site.id}/edit`} className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-stone-100 px-3 text-sm font-bold">Edit</Link><button onClick={() => void remove(site)} className="min-h-[48px] rounded-xl border border-red-200 px-3 text-sm font-bold text-red-700">Delete</button></div></article>)}</div>}
    </div>
  </main>;
}
