"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FitnessPageLayout } from "@/components/fitness-page-layout";
import { getSite, type LandingSite } from "@/lib/site-store";

export default function GeneratedSite({ params }: { params: { siteId: string } }) {
  const [site, setSite] = useState<LandingSite>();
  useEffect(() => { void getSite(params.siteId).then(setSite).catch(() => setSite(undefined)); }, [params.siteId]);
  if (!site) return <main className="grid min-h-screen place-items-center p-6 text-center"><div><h1 className="text-3xl font-bold">Landing page not found</h1><p className="mt-3 text-black/60">This local preview is available on the browser where it was created.</p><Link className="mt-6 inline-flex min-h-[48px] items-center rounded-full bg-black px-5 text-white" href="/">Open builder</Link></div></main>;
  return <><div className="fixed bottom-4 right-4 z-50 flex gap-2"><Link href={`/sites/${site.id}/edit`} className="inline-flex min-h-[48px] items-center rounded-full bg-black px-5 text-sm font-bold text-white shadow-xl">Edit page</Link></div><FitnessPageLayout config={site.config} /></>;
}
