-- Run this only if the original `landing_pages` migration was already applied.
alter table public.landing_pages rename to fitnesscoachtemplate_landing_pages;
alter index public.landing_pages_updated_at_idx rename to fitnesscoachtemplate_landing_pages_updated_at_idx;

alter policy "Public landing pages are readable" on public.fitnesscoachtemplate_landing_pages rename to "fitnesscoachtemplate_public_pages_read";
alter policy "Anonymous builder can create pages" on public.fitnesscoachtemplate_landing_pages rename to "fitnesscoachtemplate_anon_pages_insert";
alter policy "Anonymous builder can update pages" on public.fitnesscoachtemplate_landing_pages rename to "fitnesscoachtemplate_anon_pages_update";
alter policy "Anonymous builder can delete pages" on public.fitnesscoachtemplate_landing_pages rename to "fitnesscoachtemplate_anon_pages_delete";

alter function public.set_landing_page_updated_at() rename to set_fitnesscoachtemplate_landing_page_updated_at;
alter trigger set_landing_page_updated_at on public.fitnesscoachtemplate_landing_pages rename to set_fitnesscoachtemplate_landing_page_updated_at;
