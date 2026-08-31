import type { FitnessPageConfig } from "@/components/fitness-page-layout";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

export interface LandingSite {
  id: string;
  name: string;
  updatedAt: string;
  config: FitnessPageConfig;
}

export const starterConfig: FitnessPageConfig = {
  brand: { background: "#F8F7F2", foreground: "#19231E", primary: "#E15D3F", headingFont: "sans", bodyFont: "sans", logoText: "FitCoach", navigation: [{ label: "Home", href: "#top" }, { label: "Programs", href: "#programs" }, { label: "Results", href: "#results" }, { label: "Memberships", href: "#pricing" }, { label: "FAQ", href: "#faq" }] },
  sections: [
    { id: "hero", type: "hero", layout: "textLeftImageRight", paddingTop: "xl", paddingBottom: "xl", animation: { fade: true, shift: "up", speed: "normal", hover: "scale" }, content: { eyebrow: "Personal coaching", heading: "Build strength for the life you want.", body: "High-touch coaching, clear programming, and a community that keeps you moving.", actions: [{ label: "Book your consultation", href: "#contact" }] }, media: { src: "/images/fitness-hero.svg", alt: "Fitness coaching illustration", aspect: "portrait" } },
    { id: "programs", type: "content", layout: "textRightImageLeft", paddingTop: "lg", paddingBottom: "lg", animation: { fade: true, shift: "left" }, content: { eyebrow: "Our method", heading: "A plan made around your goals.", body: "Your program adapts as you do.", bullets: ["Personal programming", "Weekly accountability", "Small group sessions", "Habit coaching"] }, media: { src: "/images/fitness-program.svg", alt: "Trainer and client illustration", aspect: "video" } },
    { id: "pricing", type: "pricing", layout: "centeredVertical", paddingTop: "lg", paddingBottom: "lg", content: { eyebrow: "Memberships", heading: "Choose your next level.", body: "Simple plans, serious support.", cards: [{ title: "Foundation", price: "$99/mo", text: "Programming and community access." }, { title: "Performance", price: "$179/mo", text: "Personal coaching and movement review." }, { title: "Elite", price: "$299/mo", text: "Full coaching for ambitious goals." }] } },
    { id: "results", type: "beforeAfter", layout: "centeredVertical", paddingTop: "lg", paddingBottom: "lg", content: { eyebrow: "Member wins", heading: "Real people. Lasting results.", body: "Use a grid, slider, or infinite-scroll treatment for transformations.", beforeAfterStyle: "grid", cards: [{ title: "Stronger in 12 weeks", text: "Confidence and consistency built one session at a time." }, { title: "Moving without pain", text: "A stronger body for a fuller life." }, { title: "New personal best", text: "Focused training, measurable progress." }] } },
    { id: "faq", type: "faq", layout: "centeredVertical", paddingTop: "lg", paddingBottom: "xl", content: { eyebrow: "Questions", heading: "Everything you need to know.", cards: [{ title: "Do I need to be fit to start?", text: "No. Every program begins at your current level." }, { title: "Can I train around an injury?", text: "We adapt training with your clinician's guidance." }, { title: "How often should I train?", text: "Most members begin with two to three focused sessions weekly." }] } },
  ],
};

type LandingPageRow = { slug: string; name: string; config: FitnessPageConfig; updated_at: string };
const mediaBucket = "fitnesscoachtemplate-media";

function asSite(row: LandingPageRow): LandingSite { return { id: row.slug, name: row.name, config: row.config, updatedAt: row.updated_at }; }

function storagePathFromUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    const prefix = `/storage/v1/object/public/${mediaBucket}/`;
    return url.pathname.startsWith(prefix) ? decodeURIComponent(url.pathname.slice(prefix.length)) : undefined;
  } catch { return undefined; }
}

/** Finds every Supabase Storage object URL stored inside a page's JSON configuration. */
function mediaPaths(config: FitnessPageConfig): string[] {
  const paths = new Set<string>();
  const visit = (value: unknown) => {
    if (typeof value === "string") { const path = storagePathFromUrl(value); if (path) paths.add(path); return; }
    if (Array.isArray(value)) { value.forEach(visit); return; }
    if (value && typeof value === "object") Object.values(value).forEach(visit);
  };
  visit(config);
  return [...paths];
}

function requireSupabase() {
  if (!isSupabaseConfigured) throw new Error("Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local, then restart the app.");
}

export async function getSites(): Promise<LandingSite[]> {
  requireSupabase();
  const { data, error } = await supabase.from("fitnesscoachtemplate_landing_pages").select("slug,name,config,updated_at").order("updated_at", { ascending: false });
  if (error) throw new Error(`Could not load webpages: ${error.message}`);
  return (data as LandingPageRow[]).map(asSite);
}

export async function getSite(id: string): Promise<LandingSite | undefined> {
  requireSupabase();
  const { data, error } = await supabase.from("fitnesscoachtemplate_landing_pages").select("slug,name,config,updated_at").eq("slug", id).maybeSingle();
  if (error) throw new Error(`Could not load webpage: ${error.message}`);
  return data ? asSite(data as LandingPageRow) : undefined;
}

export async function saveSite(site: LandingSite) {
  requireSupabase();
  const { error } = await supabase.from("fitnesscoachtemplate_landing_pages").upsert({ slug: site.id, name: site.name, config: site.config }, { onConflict: "slug" });
  if (error) throw new Error(`Could not save webpage: ${error.message}`);
}

export async function deleteSite(id: string) {
  requireSupabase();
  const { data: page, error: pageError } = await supabase.from("fitnesscoachtemplate_landing_pages").select("config").eq("slug", id).maybeSingle();
  if (pageError) throw new Error(`Could not load webpage media: ${pageError.message}`);
  if (!page) return;

  const paths = mediaPaths((page as { config: FitnessPageConfig }).config);
  if (paths.length) {
    // Avoid deleting a file when a duplicated/other page also points to it.
    const { data: otherPages, error: referencesError } = await supabase.from("fitnesscoachtemplate_landing_pages").select("config").neq("slug", id);
    if (referencesError) throw new Error(`Could not check webpage media references: ${referencesError.message}`);
    const sharedPaths = new Set((otherPages as Array<{ config: FitnessPageConfig }>).flatMap((other) => mediaPaths(other.config)));
    const removablePaths = paths.filter((path) => !sharedPaths.has(path));
    if (removablePaths.length) {
      const { error: mediaError } = await supabase.storage.from(mediaBucket).remove(removablePaths);
      if (mediaError) throw new Error(`Could not delete webpage media: ${mediaError.message}`);
    }
  }
  const { error } = await supabase.from("fitnesscoachtemplate_landing_pages").delete().eq("slug", id);
  if (error) throw new Error(`Could not delete webpage: ${error.message}`);
}
