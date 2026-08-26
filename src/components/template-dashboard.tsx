"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FitnessPageConfig, FitnessSection, SectionType } from "@/components/fitness-page-layout";
import { deleteSite, getSite, getSites, saveSite, starterConfig, type LandingSite } from "@/lib/site-store";
import { isSupabaseConfigured } from "@/lib/supabase";
import { SupabaseMediaUpload } from "@/components/supabase-media-upload";

const sectionLabels: Record<SectionType, string> = { hero: "Hero", content: "Content", pricing: "Pricing", testimonials: "Testimonials", faq: "FAQ", beforeAfter: "Before / After" };
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
const toSlug = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || "untitled-page";

function freshSection(type: SectionType): FitnessSection {
  const templates: Record<SectionType, FitnessSection> = {
    hero: { id: "hero", type, layout: "textLeftImageRight", paddingTop: "xl", paddingBottom: "xl", content: { eyebrow: "Your business", heading: "A clear, compelling promise.", body: "Explain why your coaching is different.", actions: [{ label: "Get started", href: "#contact" }] } },
    content: { id: "content", type, layout: "textLeftImageRight", paddingTop: "lg", paddingBottom: "lg", content: { eyebrow: "Your approach", heading: "Content section heading", body: "Explain your service here.", bullets: ["Benefit one", "Benefit two"] } },
    pricing: { id: "pricing", type, layout: "centeredVertical", paddingTop: "lg", paddingBottom: "lg", content: { heading: "Membership options", cards: [{ title: "Plan one", price: "$99", text: "Plan description" }] } },
    testimonials: { id: "testimonials", type, layout: "centeredVertical", paddingTop: "lg", paddingBottom: "lg", content: { heading: "What members say", cards: [{ title: "Member name", text: "An excellent result and experience." }] } },
    faq: { id: "faq", type, layout: "centeredVertical", paddingTop: "lg", paddingBottom: "lg", content: { heading: "Frequently asked questions", cards: [{ title: "A common question", text: "A reassuring answer." }] } },
    beforeAfter: { id: "results", type, layout: "centeredVertical", paddingTop: "lg", paddingBottom: "lg", content: { heading: "Member transformations", beforeAfterStyle: "grid", cards: [{ title: "Member result", text: "Their story." }] } },
  };
  return { ...templates[type], id: `${type}-${Date.now()}` };
}

export function TemplateDashboard({ siteId }: { siteId?: string }) {
  const router = useRouter();
  const [siteName, setSiteName] = useState("New fitness landing page");
  const [config, setConfig] = useState<FitnessPageConfig>(() => clone(starterConfig));
  const [activeId, setActiveId] = useState("hero");
  const [sites, setSites] = useState<LandingSite[]>([]);
  const [storageError, setStorageError] = useState<string>();
  const [storageNotice, setStorageNotice] = useState<string>();

  useEffect(() => {
    void (async () => {
      try {
        const savedSites = await getSites();
        setSites(savedSites);
        if (siteId) { const existing = await getSite(siteId); if (existing) { setSiteName(existing.name); setConfig(existing.config); setActiveId(existing.config.sections[0]?.id ?? ""); } }
      } catch (error) { setStorageError(error instanceof Error ? error.message : "Could not connect to storage."); }
    })();
  }, [siteId]);

  const active = useMemo(() => config.sections.find((section) => section.id === activeId) ?? config.sections[0], [config.sections, activeId]);
  const patchBrand = (key: keyof FitnessPageConfig["brand"], value: string) => setConfig((current) => ({ ...current, brand: { ...current.brand, [key]: value } }));
  const patchSection = (patch: Partial<FitnessSection>) => setConfig((current) => ({ ...current, sections: current.sections.map((section) => section.id === activeId ? { ...section, ...patch } : section) }));
  const patchContent = (key: "eyebrow" | "heading" | "body", value: string) => patchSection({ content: { ...active.content, [key]: value } });
  const move = (direction: -1 | 1) => setConfig((current) => { const index = current.sections.findIndex((section) => section.id === activeId); const target = index + direction; if (target < 0 || target >= current.sections.length) return current; const sections = [...current.sections]; [sections[index], sections[target]] = [sections[target], sections[index]]; return { ...current, sections }; });
  const create = async () => {
    const name = siteName.trim() || "Untitled landing page";
    const baseSlug = toSlug(name);
    try {
      const storedSites = await getSites();
      const id = siteId ?? (() => { let candidate = baseSlug; let suffix = 2; const existingIds = new Set(storedSites.map((site) => site.id)); while (existingIds.has(candidate)) candidate = `${baseSlug}-${suffix++}`; return candidate; })();
      await saveSite({ id, name, config, updatedAt: new Date().toISOString() });
      setSites(await getSites());
      setStorageNotice(`Saved “${name}” to Supabase.`);
      router.push(`/sites/${id}`);
    } catch (error) { setStorageError(error instanceof Error ? error.message : "Could not save webpage."); }
  };
  const removePage = async (id: string, name: string) => {
    if (!window.confirm(`Delete “${name}”? This cannot be undone.`)) return;
    try {
      await deleteSite(id);
      const updated = await getSites();
      setSites(updated);
      setStorageNotice(`Deleted “${name}” from Supabase.`);
      if (siteId === id) router.push("/");
    } catch (error) { setStorageError(error instanceof Error ? error.message : "Could not delete webpage."); }
  };

  return <main className="min-h-screen overflow-x-hidden bg-[#F4F5F1] text-[#1C2922]">
    <header className="sticky top-0 z-20 flex min-h-[72px] items-center justify-between border-b border-black/10 bg-[#F4F5F1]/95 px-4 backdrop-blur md:px-8">
      <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-[#D95B3E]">FitCanvas</p><h1 className="text-lg font-bold">Landing page builder</h1></div>
      <div className="flex gap-2"><button onClick={() => router.push("/pages")} className="min-h-[48px] rounded-full px-4 text-sm font-semibold hover:bg-black/5">My pages ({sites.length})</button>{siteId && <button onClick={() => void removePage(siteId, siteName)} className="min-h-[48px] rounded-full px-4 text-sm font-bold text-red-700 hover:bg-red-50">Delete</button>}<button onClick={() => void create()} className="min-h-[48px] rounded-full bg-[#D95B3E] px-5 text-sm font-bold text-white shadow-lg shadow-orange-900/15">{siteId ? "Save changes" : "Create Webpage"}</button></div>
    </header>
    <div className="mx-auto grid max-w-[1600px] gap-6 p-4 lg:grid-cols-[270px_minmax(0,1fr)_340px] lg:p-7">
      <aside className="rounded-3xl bg-white p-4 shadow-sm lg:sticky lg:top-24 lg:h-[calc(100vh-7rem)]">
        <label className="text-xs font-bold uppercase tracking-wider opacity-50">Page name</label><input value={siteName} onChange={(event) => setSiteName(event.target.value)} className="mt-2 min-h-[48px] w-full rounded-xl bg-stone-100 px-3 font-semibold outline-none ring-[#D95B3E] focus:ring-2" />
        <div className="mt-6 flex items-center justify-between"><p className="text-xs font-bold uppercase tracking-wider opacity-50">Sections</p><span className="text-xs opacity-50">{config.sections.length}</span></div>
        <div className="mt-3 space-y-1">{config.sections.map((section, index) => <button key={section.id} onClick={() => setActiveId(section.id)} className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold ${activeId === section.id ? "bg-[#1C2922] text-white" : "hover:bg-stone-100"}`}><span className="grid h-6 w-6 place-items-center rounded-full bg-black/10 text-xs">{index + 1}</span><span className="truncate">{sectionLabels[section.type ?? "content"]}</span>{section.isHidden && <span className="ml-auto text-xs opacity-50">Hidden</span>}</button>)}</div>
        <div className="mt-5 grid grid-cols-2 gap-2">{(Object.keys(sectionLabels) as SectionType[]).map((type) => <button key={type} onClick={() => { const next = freshSection(type); setConfig((current) => ({ ...current, sections: [...current.sections, next] })); setActiveId(next.id); }} className="min-h-[48px] rounded-xl border border-black/10 px-2 text-xs font-semibold hover:border-[#D95B3E] hover:text-[#D95B3E]">+ {sectionLabels[type]}</button>)}</div>
        {sites.length > 0 && <div className="mt-7 border-t border-black/10 pt-5"><p className="text-xs font-bold uppercase tracking-wider opacity-50">Saved webpages</p><div className="mt-3 space-y-2">{sites.map((site) => <div key={site.id} className="flex min-h-[48px] items-center rounded-xl bg-stone-100 px-3"><Link href={`/sites/${site.id}`} className="min-w-0 flex-1 truncate text-sm font-semibold hover:text-[#D95B3E]">{site.name}</Link><button onClick={() => router.push(`/sites/${site.id}/edit`)} className="ml-2 min-h-[40px] px-2 text-xs font-semibold opacity-50 hover:opacity-100">Edit</button><button aria-label={`Delete ${site.name}`} onClick={() => void removePage(site.id, site.name)} className="min-h-[40px] px-2 text-xs font-bold text-red-600">Delete</button></div>)}</div></div>}
      </aside>

      <section className="min-w-0 rounded-[2rem] bg-white p-5 shadow-sm md:p-9">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-[#D95B3E]">Live canvas</p><h2 className="mt-1 text-2xl font-bold">{siteName}</h2></div><span className="rounded-full bg-stone-100 px-3 py-2 text-xs font-medium">Responsive preview enabled</span></div>
        <div className="overflow-hidden rounded-3xl border border-black/10 bg-[#F8F7F2] p-4 shadow-inner md:p-7"><Preview config={config} /></div>
      </section>

      <aside className="space-y-5 lg:sticky lg:top-24 lg:h-[calc(100vh-7rem)] lg:overflow-y-auto lg:pb-6">
        <Panel title="Branding"><ColorField label="Primary color" value={config.brand.primary} onChange={(value) => patchBrand("primary", value)} /><ColorField label="Page background" value={config.brand.background} onChange={(value) => patchBrand("background", value)} /><SupabaseMediaUpload label="Whole-page background image" accept="image/*" value={config.brand.backgroundImage} onUploaded={(url) => patchBrand("backgroundImage", url)} /><label className="mt-4 block text-sm font-semibold">Heading font<select value={config.brand.headingFont ?? "sans"} onChange={(event) => patchBrand("headingFont", event.target.value)} className="mt-2 min-h-[48px] w-full rounded-xl border border-black/10 bg-white px-3"><option value="sans">Sans serif</option><option value="serif">Serif</option><option value="mono">Mono</option></select></label></Panel>
        {active && <Panel title={`${sectionLabels[active.type ?? "content"]} settings`}><label className="block text-sm font-semibold">Layout<select value={active.layout} onChange={(event) => patchSection({ layout: event.target.value as FitnessSection["layout"] })} className="mt-2 min-h-[48px] w-full rounded-xl border border-black/10 bg-white px-3"><option value="textLeftImageRight">Text left / image right</option><option value="textRightImageLeft">Image left / text right</option><option value="centeredVertical">Centered vertical</option></select></label><SupabaseMediaUpload label="Section background image" accept="image/*" value={active.backgroundImage} onUploaded={(url) => patchSection({ backgroundImage: url })} /><TextField label="Eyebrow" value={active.content.eyebrow ?? ""} onChange={(value) => patchContent("eyebrow", value)} /><TextField label="Headline" value={active.content.heading} onChange={(value) => patchContent("heading", value)} /><TextField label="Body copy" value={active.content.body ?? ""} multiline onChange={(value) => patchContent("body", value)} />{active.media && <><SupabaseMediaUpload label="Section image or video" value={active.media.src} onUploaded={(url, kind) => patchSection({ media: { ...active.media!, src: url, kind } })} /><TextField label="Media alt text" value={active.media.alt} onChange={(value) => patchSection({ media: { ...active.media!, alt: value } })} /></>}{active.type === "beforeAfter" && <label className="mt-4 block text-sm font-semibold">Results display<select value={active.content.beforeAfterStyle ?? "grid"} onChange={(event) => patchSection({ content: { ...active.content, beforeAfterStyle: event.target.value as "grid" | "slider" | "infiniteScroll" } })} className="mt-2 min-h-[48px] w-full rounded-xl border border-black/10 bg-white px-3"><option value="grid">Transformation grid</option><option value="slider">Before / after slider</option><option value="infiniteScroll">Infinite scroll</option></select></label>}<div className="mt-5 grid grid-cols-2 gap-2"><button onClick={() => patchSection({ isHidden: !active.isHidden })} className="min-h-[48px] rounded-xl bg-stone-100 text-sm font-bold">{active.isHidden ? "Show" : "Hide"}</button><button onClick={() => { const next = { ...clone(active), id: `${active.id}-copy-${Date.now()}` }; setConfig((current) => ({ ...current, sections: [...current.sections, next] })); setActiveId(next.id); }} className="min-h-[48px] rounded-xl bg-stone-100 text-sm font-bold">Duplicate</button><button onClick={() => move(-1)} className="min-h-[48px] rounded-xl border border-black/10 text-sm font-bold">Move up</button><button onClick={() => move(1)} className="min-h-[48px] rounded-xl border border-black/10 text-sm font-bold">Move down</button><button onClick={() => { setConfig((current) => ({ ...current, sections: current.sections.filter((section) => section.id !== activeId) })); setActiveId(config.sections.find((section) => section.id !== activeId)?.id ?? ""); }} className="col-span-2 min-h-[48px] rounded-xl border border-red-200 text-sm font-bold text-red-600">Remove section</button></div></Panel>}
      </aside>
    </div>
    {!isSupabaseConfigured && <div role="alert" className="fixed bottom-4 left-4 z-50 max-w-md rounded-2xl bg-amber-700 px-5 py-4 text-sm font-medium text-white shadow-xl">Supabase is not configured. Add the public URL and anon key to .env.local, then restart.</div>}
    {storageError && <div role="alert" className="fixed bottom-4 left-4 z-50 max-w-md rounded-2xl bg-red-700 px-5 py-4 text-sm font-medium text-white shadow-xl">{storageError}</div>}
    {storageNotice && <div role="status" className="fixed bottom-4 right-4 z-50 max-w-md rounded-2xl bg-emerald-700 px-5 py-4 text-sm font-medium text-white shadow-xl">{storageNotice}</div>}
  </main>;
}

function Preview({ config }: { config: FitnessPageConfig }) {
  return <div style={{ backgroundColor: config.brand.background, backgroundImage: config.brand.backgroundImage ? `url("${config.brand.backgroundImage}")` : undefined, backgroundSize: "cover", backgroundPosition: "center", color: config.brand.foreground }} className="overflow-hidden rounded-2xl">
    <div className="flex items-center justify-between px-5 py-4 text-xs font-bold"><span>YOUR LOGO</span><span style={{ color: config.brand.primary }}>MENU</span></div>
    {config.sections.filter((section) => !section.isHidden).map((section) => <div key={section.id} className="border-t border-black/5 px-5 py-10" style={{ backgroundImage: section.backgroundImage ? `linear-gradient(rgb(255 255 255 / 0.76), rgb(255 255 255 / 0.76)), url("${section.backgroundImage}")` : undefined, backgroundSize: "cover", backgroundPosition: "center" }}>
      <p className="text-xs font-bold uppercase tracking-widest" style={{ color: config.brand.primary }}>{section.content.eyebrow}</p>
      <div className={section.layout === "centeredVertical" ? "mx-auto max-w-xl text-center" : "grid gap-5 md:grid-cols-2"}><div className={section.layout === "textRightImageLeft" ? "md:order-2" : ""}><h3 className="mt-3 text-2xl font-bold leading-tight">{section.content.heading}</h3><p className="mt-3 text-sm leading-6 opacity-70">{section.content.body}</p></div>{section.layout !== "centeredVertical" && <div className={`aspect-video rounded-2xl bg-gradient-to-br from-stone-200 to-emerald-200 ${section.layout === "textRightImageLeft" ? "md:order-1" : ""}`} />}</div>
      {section.content.cards && <div className="mt-5 grid gap-2 sm:grid-cols-3">{section.content.cards.map((card) => <div key={card.title} className="rounded-xl bg-white/70 p-3 text-xs"><b>{card.title}</b><p className="mt-1 opacity-60">{card.text}</p></div>)}</div>}
    </div>)}
  </div>;
}
function Panel({ title, children }: { title: string; children: React.ReactNode }) { return <section className="rounded-3xl bg-white p-5 shadow-sm"><h2 className="text-sm font-bold">{title}</h2>{children}</section>; }
function TextField({ label, value, onChange, multiline = false }: { label: string; value: string; onChange: (value: string) => void; multiline?: boolean }) { const classes = "mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm outline-none ring-[#D95B3E] focus:ring-2"; return <label className="mt-4 block text-sm font-semibold">{label}{multiline ? <textarea value={value} onChange={(event) => onChange(event.target.value)} className={`${classes} min-h-24`} /> : <input value={value} onChange={(event) => onChange(event.target.value)} className={`${classes} min-h-[48px]`} />}</label>; }
function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) { return <label className="mt-4 flex items-center justify-between gap-3 text-sm font-semibold">{label}<span className="flex items-center gap-2 rounded-xl border border-black/10 p-1"><input aria-label={label} type="color" value={value} onChange={(event) => onChange(event.target.value)} className="h-8 w-8 cursor-pointer rounded-lg border-0 bg-transparent" /><input value={value} onChange={(event) => onChange(event.target.value)} className="w-20 bg-transparent text-xs outline-none" /></span></label>; }
