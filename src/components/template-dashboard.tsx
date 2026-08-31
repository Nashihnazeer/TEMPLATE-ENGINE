"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import type {
  ActionNode,
  FitnessPageConfig,
  FitnessSection,
  HeroLayoutConfig,
  HeroElementPosition,
  ContentLayoutConfig,
  BeforeAfterLayoutConfig,
  BeforeAfterCard,
  SectionType,
} from "@/components/fitness-page-layout";

import {
  deleteSite,
  getSite,
  getSites,
  saveSite,
  starterConfig,
  type LandingSite,
} from "@/lib/site-store";

import { isSupabaseConfigured } from "@/lib/supabase";
import { SupabaseMediaUpload } from "@/components/supabase-media-upload";

const sectionLabels: Record<SectionType, string> = {
  hero: "Hero",
  content: "Content",
  pricing: "Pricing",
  testimonials: "Testimonials",
  faq: "FAQ",
  beforeAfter: "Before / After",
};

const clone = <T,>(value: T): T =>
  JSON.parse(JSON.stringify(value));

const toSlug = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "") || "untitled-page";

function freshSection(type: SectionType): FitnessSection {
  const templates: Record<SectionType, FitnessSection> = {
    hero: {
      id: "hero",
      type,
      layout: "textLeftImageRight",
      paddingTop: "xl",
      paddingBottom: "xl",
      content: {
        eyebrow: "Your business",
        heading: "A clear, compelling promise.",
        body: "Explain why your coaching is different.",
        actions: [
          {
            label: "Get started",
            href: "#contact",
            variant: "solid",
            shape: "pill",
            size: "md",
          },
        ],
      },
    },

    content: {
      id: "content",
      type,
      layout: "textLeftImageRight",
      paddingTop: "lg",
      paddingBottom: "lg",
      content: {
        eyebrow: "Your approach",
        heading: "Content section heading",
        body: "Explain your service here.",
        bullets: ["Benefit one", "Benefit two"],
      },
    },

    pricing: {
      id: "pricing",
      type,
      layout: "centeredVertical",
      paddingTop: "lg",
      paddingBottom: "lg",
      content: {
        heading: "Membership options",
        cards: [
          {
            title: "Plan one",
            price: "$99",
            text: "Plan description",
          },
        ],
      },
    },

    testimonials: {
      id: "testimonials",
      type,
      layout: "centeredVertical",
      paddingTop: "lg",
      paddingBottom: "lg",
      content: {
        heading: "What members say",
        cards: [
          {
            title: "Member name",
            text: "An excellent result and experience.",
          },
        ],
      },
    },

    faq: {
      id: "faq",
      type,
      layout: "centeredVertical",
      paddingTop: "lg",
      paddingBottom: "lg",
      content: {
        heading: "Frequently asked questions",
        cards: [
          {
            title: "A common question",
            text: "A reassuring answer.",
          },
        ],
      },
    },

    beforeAfter: {
      id: "results",
      type,
      layout: "centeredVertical",
      paddingTop: "lg",
      paddingBottom: "lg",
      content: {
        heading: "Member transformations",
        beforeAfterStyle: "grid",
        cards: [
          {
            title: "Member result",
            text: "Their story.",
          },
        ],
      },
    },
  };

  return {
    ...templates[type],
    id: `${type}-${Date.now()}`,
  };
}

function RangeField({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  suffix = "%",
  onChange,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  onChange: (value: number) => void;
}) {
  const handleInput = (
    event: React.FormEvent<HTMLInputElement>
  ) => {
    onChange(Number(event.currentTarget.value));
  };

  return (
    <label className="block select-none text-xs font-bold">
      <div className="flex justify-between gap-3">
        <span>{label}</span>
        <span className="font-medium opacity-60">
          {value}{suffix}
        </span>
      </div>

      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onInput={handleInput}
        onChange={handleInput}
        className="mt-2 block w-full cursor-grab touch-none active:cursor-grabbing"
        aria-label={label}
      />
    </label>
  );
}

export function TemplateDashboard({
  siteId,
}: {
  siteId?: string;
}) {
  const router = useRouter();

  // Keep the outer document fixed. All scrolling happens inside the
  // existing editor panes; state changes must not disable their scrollports.
  useEffect(() => {
    const previousHtmlOverflow =
      document.documentElement.style.overflow;
    const previousBodyOverflow =
      document.body.style.overflow;

    document.documentElement.style.overflow =
      "hidden";
    document.body.style.overflow =
      "hidden";

    return () => {
      document.documentElement.style.overflow =
        previousHtmlOverflow;
      document.body.style.overflow =
        previousBodyOverflow;
    };
  }, []);

  const [siteName, setSiteName] = useState(
    "New fitness landing page"
  );

  const [config, setConfig] =
    useState<FitnessPageConfig>(() =>
      clone(starterConfig)
    );

  useEffect(() => {
    if (siteId) return;

    initialSectionBackgrounds.current =
      Object.fromEntries(
        starterConfig.sections.map(
          (section) => [
            section.id,
            section.backgroundImage,
          ]
        )
      );
  }, [siteId]);

  const [activeId, setActiveId] = useState("hero");

  const [sites, setSites] = useState<LandingSite[]>([]);

  const [storageError, setStorageError] =
    useState<string>();

  const [storageNotice, setStorageNotice] =
    useState<string>();

  const initialSectionBackgrounds =
    useRef<Record<string, string | undefined>>({});

  // A section background is an explicit override only after the user
  // uploads/replaces it in the current editor session. This prevents a
  // previously saved page's old section wallpaper from blocking a new
  // global page background.
  const explicitSectionBackgroundOverrides =
    useRef<Set<string>>(new Set());

  useEffect(() => {
    void (async () => {
      try {
        const savedSites = await getSites();

        setSites(savedSites);

        if (siteId) {
          const existing = await getSite(siteId);

          if (existing) {
            setSiteName(existing.name);
            explicitSectionBackgroundOverrides.current.clear();
            initialSectionBackgrounds.current =
              Object.fromEntries(
                existing.config.sections.map(
                  (section) => [
                    section.id,
                    section.backgroundImage,
                  ]
                )
              );
            setConfig(existing.config);
            setActiveId(
              existing.config.sections[0]?.id ?? ""
            );
          }
        }
      } catch (error) {
        setStorageError(
          error instanceof Error
            ? error.message
            : "Could not connect to storage."
        );
      }
    })();
  }, [siteId]);

  const active = useMemo(
    () =>
      config.sections.find(
        (section) => section.id === activeId
      ) ?? config.sections[0],
    [config.sections, activeId]
  );

  const patchBrand = (
    key: keyof FitnessPageConfig["brand"],
    value: string
  ) => {
    setConfig((current) => {
      if (
        key === "backgroundImage" &&
        value !== current.brand.backgroundImage
      ) {
        return {
          ...current,
          brand: {
            ...current.brand,
            [key]: value,
          },
          sections: current.sections.map((section) =>
            explicitSectionBackgroundOverrides.current.has(
              section.id
            )
              ? section
              : {
                  ...section,
                  backgroundImage: undefined,
                }
          ),
        };
      }

      return {
        ...current,
        brand: {
          ...current.brand,
          [key]: value,
        },
      };
    });
  };

  const updateNavigation = (
    index: number,
    key: "label" | "href",
    value: string
  ) => {
    setConfig((current) => ({
      ...current,
      brand: {
        ...current.brand,
        navigation: (
          current.brand.navigation ?? []
        ).map((item, itemIndex) =>
          itemIndex === index
            ? {
                ...item,
                [key]: value,
              }
            : item
        ),
      },
    }));
  };

  const addNavigation = () => {
    setConfig((current) => ({
      ...current,
      brand: {
        ...current.brand,
        navigation: [
          ...(current.brand.navigation ?? []),
          {
            id: `navigation-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            label: "New link",
            href: "#",
          },
        ],
      },
    }));
  };

  const removeNavigation = (index: number) => {
    setConfig((current) => ({
      ...current,
      brand: {
        ...current.brand,
        navigation: (
          current.brand.navigation ?? []
        ).filter(
          (_, itemIndex) => itemIndex !== index
        ),
      },
    }));
  };

  const patchSection = (
    patch: Partial<FitnessSection>
  ) => {
    setConfig((current) => ({
      ...current,
      sections: current.sections.map(
        (section) =>
          section.id === activeId
            ? {
                ...section,
                ...patch,
              }
            : section
      ),
    }));
  };

  const patchContent = (
    key: "eyebrow" | "heading" | "body",
    value: string
  ) => {
    if (!active) return;

    patchSection({
      content: {
        ...active.content,
        [key]: value,
      },
    });
  };

  /*
   * ---------------------------------------------------------
   * BUTTON MANAGEMENT
   * ---------------------------------------------------------
   */

  const updateAction = (
    index: number,
    key:
      | "label"
      | "href"
      | "variant"
      | "shape"
      | "size"
      | "backgroundColor"
      | "textColor"
      | "borderColor",
    value: string
  ) => {
    if (!active) return;

    patchSection({
      content: {
        ...active.content,
        actions: (
          active.content.actions ?? []
        ).map((action, actionIndex) =>
          actionIndex === index
            ? {
                ...action,
                [key]: value,
              }
            : action
        ),
      },
    });
  };

  const addAction = () => {
    if (!active) return;

    const actions = active.content.actions ?? [];

    patchSection({
      content: {
        ...active.content,
        actions: [
          ...actions,
          {
            label: `Button ${actions.length + 1}`,
            href: "#",
            variant: "solid",
            shape: "pill",
            size: "md",
          },
        ],
      },
    });
  };

  const removeAction = (index: number) => {
    if (!active) return;

    patchSection({
      content: {
        ...active.content,
        actions: (
          active.content.actions ?? []
        ).filter(
          (_, actionIndex) => actionIndex !== index
        ),
      },
    });
  };

  const updateActionPosition = (
    index: number,
    axis: "x" | "y",
    value: number
  ) => {
    if (!active) return;

    patchSection({
      content: {
        ...active.content,
        actions: (
          active.content.actions ?? []
        ).map((action, actionIndex) =>
          actionIndex === index
            ? {
                ...action,
                position: {
                  x: action.position?.x ?? 50,
                  y: action.position?.y ?? 50,
                  [axis]: value,
                },
              }
            : action
        ),
      },
    });
  };

  /*
   * ---------------------------------------------------------
   * HERO VISUAL POSITIONING
   * ---------------------------------------------------------
   * All Hero elements use percentage-based coordinates so the
   * layout remains responsive.
   */

  const updateHeroElement = (
    element:
      | "eyebrow"
      | "heading"
      | "body"
      | "media"
      | "actions",
    key: "x" | "y" | "width" | "height" | "fontSize",
    value: number
  ) => {
    if (!active || active.type !== "hero") return;

    const currentHero = active.heroLayout ?? {};
    const currentElement = currentHero[element] ?? {
      x: 50,
      y: 50,
    };

    patchSection({
      heroLayout: {
        ...currentHero,
        [element]: {
          ...currentElement,
          [key]: value,
        },
      } as HeroLayoutConfig,
    });
  };

  const updateHeroHeight = (value: number) => {
    if (!active || active.type !== "hero") return;

    patchSection({
      heroLayout: {
        ...(active.heroLayout ?? {}),
        height: value,
      },
    });
  };

  /*
   * ---------------------------------------------------------
   * CONTENT VISUAL POSITIONING
   * ---------------------------------------------------------
   * Same live canvas controls as Hero, but stored in
   * active.contentLayout.
   */
  const updateContentElement = (
    element:
      | "eyebrow"
      | "heading"
      | "body"
      | "media"
      | "actions"
      | "bullets"
      | "stat"
      | "cards",
    key: "x" | "y" | "width" | "height" | "fontSize",
    value: number
  ) => {
    if (!active || !["content", "pricing", "testimonials", "faq"].includes(
        active.type ?? ""
      )) return;

    const currentContent = active.contentLayout ?? {};
    const currentElement = currentContent[element] ?? {
      x: 50,
      y: 50,
    };

    patchSection({
      contentLayout: {
        ...currentContent,
        [element]: {
          ...currentElement,
          [key]: value,
        },
      } as ContentLayoutConfig,
    });
  };

  const updateContentHeight = (value: number) => {
    if (!active || !["content", "pricing", "testimonials", "faq"].includes(
        active.type ?? ""
      )) return;

    patchSection({
      contentLayout: {
        ...(active.contentLayout ?? {}),
        height: value,
      },
    });
  };

  const contentPosition = (
    element:
      | "eyebrow"
      | "heading"
      | "body"
      | "media"
      | "actions"
      | "bullets"
      | "stat"
      | "cards"
  ) => {
    if (!active || !["content", "pricing", "testimonials", "faq"].includes(
        active.type ?? ""
      )) {
      return undefined;
    }

    return active.contentLayout?.[element];
  };

  const contentValue = (
    element:
      | "eyebrow"
      | "heading"
      | "body"
      | "media"
      | "actions"
      | "bullets"
      | "stat"
      | "cards",
    key: "x" | "y" | "width" | "height" | "fontSize",
    fallback: number
  ) => {
    return contentPosition(element)?.[key] ?? fallback;
  };

  const heroPosition = (
    element:
      | "eyebrow"
      | "heading"
      | "body"
      | "media"
      | "actions"
  ) => {
    if (!active || active.type !== "hero") {
      return undefined;
    }

    return active.heroLayout?.[element];
  };

  const heroValue = (
    element:
      | "eyebrow"
      | "heading"
      | "body"
      | "media"
      | "actions",
    key: "x" | "y" | "width" | "height" | "fontSize",
    fallback: number
  ) => {
    return heroPosition(element)?.[key] ?? fallback;
  };

  const toggleActionPosition = (
    index: number,
    enabled: boolean
  ) => {
    if (!active) return;

    patchSection({
      content: {
        ...active.content,
        actions: (
          active.content.actions ?? []
        ).map((action, actionIndex) =>
          actionIndex === index
            ? {
                ...action,
                position: enabled
                  ? {
                      x: action.position?.x ?? 50,
                      y: action.position?.y ?? 50,
                    }
                  : undefined,
              }
            : action
        ),
      },
    });
  };

  /*
   * ---------------------------------------------------------
   * CARD MANAGEMENT
   * ---------------------------------------------------------
   */

  const updateCard = (
    index: number,
    key: "title" | "text" | "price",
    value: string
  ) => {
    if (!active) return;

    patchSection({
      content: {
        ...active.content,
        cards: (
          active.content.cards ?? []
        ).map((card, cardIndex) =>
          cardIndex === index
            ? {
                ...card,
                [key]: value,
              }
            : card
        ),
      },
    });
  };

  const addCard = () => {
    if (!active) return;

    patchSection({
      content: {
        ...active.content,
        cards: [
          ...(active.content.cards ?? []),
          {
            title: "New card",
            text: "Add a description here.",
            ...(active.type === "pricing"
              ? { price: "$0" }
              : {}),
          },
        ],
      },
    });
  };

  const removeCard = (index: number) => {
    if (!active) return;

    patchSection({
      content: {
        ...active.content,
        cards: (
          active.content.cards ?? []
        ).filter(
          (_, cardIndex) => cardIndex !== index
        ),
      },
    });
  };

  const uploadCardMedia = (
    index: number,
    src: string,
    kind: "image" | "video"
  ) => {
    if (!active) return;

    patchSection({
      content: {
        ...active.content,
        cards: (
          active.content.cards ?? []
        ).map((card, cardIndex) =>
          cardIndex === index
            ? {
                ...card,
                media: {
                  src,
                  kind,
                  alt: card.title,
                  aspect: "video",
                },
              }
            : card
        ),
      },
    });
  };

  const move = (direction: -1 | 1) => {
    setConfig((current) => {
      const index =
        current.sections.findIndex(
          (section) => section.id === activeId
        );

      const target = index + direction;

      if (
        index < 0 ||
        target < 0 ||
        target >= current.sections.length
      ) {
        return current;
      }

      const sections = [
        ...current.sections,
      ];

      [sections[index], sections[target]] = [
        sections[target],
        sections[index],
      ];

      return {
        ...current,
        sections,
      };
    });
  };

  /*
   * ---------------------------------------------------------
   * SAVE / DELETE
   * ---------------------------------------------------------
   */

  const create = async () => {
    const name =
      siteName.trim() || "Untitled landing page";

    const baseSlug = toSlug(name);

    try {
      const storedSites = await getSites();

      const id =
        siteId ??
        (() => {
          let candidate = baseSlug;
          let suffix = 2;

          const existingIds = new Set(
            storedSites.map((site) => site.id)
          );

          while (existingIds.has(candidate)) {
            candidate = `${baseSlug}-${suffix++}`;
          }

          return candidate;
        })();

      await saveSite({
        id,
        name,
        config,
        updatedAt: new Date().toISOString(),
      });

      setSites(await getSites());

      setStorageNotice(
        `Saved “${name}” to Supabase.`
      );

      router.push(`/sites/${id}`);
    } catch (error) {
      setStorageError(
        error instanceof Error
          ? error.message
          : "Could not save webpage."
      );
    }
  };

  const removePage = async (
    id: string,
    name: string
  ) => {
    if (
      !window.confirm(
        `Delete “${name}”? This cannot be undone.`
      )
    ) {
      return;
    }

    try {
      await deleteSite(id);

      const updated = await getSites();

      setSites(updated);

      setStorageNotice(
        `Deleted “${name}” from Supabase.`
      );

      if (siteId === id) {
        router.push("/");
      }
    } catch (error) {
      setStorageError(
        error instanceof Error
          ? error.message
          : "Could not delete webpage."
      );
    }
  };

  return (
    <main className="flex h-screen min-h-0 flex-col overflow-x-hidden bg-[#F4F5F1] text-[#1C2922] sm:min-h-screen sm:h-auto lg:h-screen lg:min-h-0 lg:max-h-screen lg:overflow-hidden text-[#1C2922]">
      <style jsx global>{`
        html,
        body {
          scrollbar-width: none;
          overflow-anchor: none;
        }

        [data-live-preview-scroll],
        aside {
          overflow-anchor: none;
        }

        html::-webkit-scrollbar,
        body::-webkit-scrollbar {
          display: none;
          width: 0;
          height: 0;
        }
      `}</style>
      <header className="z-20 flex h-[72px] min-h-[72px] shrink-0 items-center justify-between border-b border-black/10 bg-[#F4F5F1]/95 px-4 backdrop-blur md:px-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#D95B3E]">
            FitCanvas
          </p>

          <h1 className="text-lg font-bold">
            Landing page builder
          </h1>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => router.push("/pages")}
            className="min-h-[48px] rounded-full px-4 text-sm font-semibold hover:bg-black/5"
          >
            My pages ({sites.length})
          </button>

          {siteId && (
            <button
              onClick={() =>
                void removePage(siteId, siteName)
              }
              className="min-h-[48px] rounded-full px-4 text-sm font-bold text-red-700 hover:bg-red-50"
            >
              Delete
            </button>
          )}

          <button
            onClick={() => void create()}
            className="min-h-[48px] rounded-full bg-[#D95B3E] px-5 text-sm font-bold text-white shadow-lg shadow-orange-900/15"
          >
            {siteId
              ? "Save changes"
              : "Create Webpage"}
          </button>
        </div>
      </header>

      <div className="mx-auto grid min-h-0 w-full max-w-[1600px] flex-1 min-h-0 grid-cols-2 grid-rows-[auto_minmax(0,1fr)] gap-2 overflow-hidden p-2 sm:grid-cols-[minmax(0,1fr)] sm:grid-rows-none sm:gap-6 sm:overflow-visible sm:p-4 lg:min-h-0 lg:overflow-hidden lg:grid-cols-[270px_minmax(0,1fr)_340px] lg:p-7">
        {/* LEFT SIDEBAR */}

        <aside className="col-span-2 h-[180px] min-h-0 w-full min-w-0 overflow-y-scroll overscroll-y-contain rounded-3xl bg-white p-2 shadow-sm sm:col-span-1 sm:min-h-[720px] sm:h-auto sm:p-4 lg:min-h-0">
          <label className="text-xs font-bold uppercase tracking-wider opacity-50">
            Page name
          </label>

          <input
            value={siteName}
            onChange={(event) =>
              setSiteName(event.target.value)
            }
            placeholder="Enter webpage name"
            aria-label="Webpage name"
            className="mt-2 min-h-[48px] w-full rounded-xl bg-stone-100 px-3 font-semibold outline-none ring-[#D95B3E] focus:ring-2"
          />

          <div className="mt-2 rounded-xl border border-black/10 bg-stone-50 px-3 py-2">
            <p className="text-[11px] font-bold uppercase tracking-wider opacity-50">
              Webpage URL
            </p>
            <p className="mt-1 truncate text-xs font-semibold">
              /sites/{toSlug(siteName || "Untitled landing page")}
            </p>
          </div>

          <div className="mt-6 flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider opacity-50">
              Sections
            </p>

            <span className="text-xs opacity-50">
              {config.sections.length}
            </span>
          </div>

          <div className="mt-3 space-y-1">
            {config.sections.map(
              (section, index) => (
                <button
                  key={section.id}
                  onClick={() =>
                    setActiveId(section.id)
                  }
                  className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold ${
                    activeId === section.id
                      ? "bg-[#1C2922] text-white"
                      : "hover:bg-stone-100"
                  }`}
                >
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-black/10 text-xs">
                    {index + 1}
                  </span>

                  <span className="truncate">
                    {
                      sectionLabels[
                        section.type ?? "content"
                      ]
                    }
                  </span>

                  {section.isHidden && (
                    <span className="ml-auto text-xs opacity-50">
                      Hidden
                    </span>
                  )}
                </button>
              )
            )}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2">
            {(
              Object.keys(
                sectionLabels
              ) as SectionType[]
            ).map((type) => (
              <button
                key={type}
                onClick={() => {
                  const next =
                    freshSection(type);

                  setConfig((current) => ({
                    ...current,
                    sections: [
                      ...current.sections,
                      next,
                    ],
                  }));

                  setActiveId(next.id);
                }}
                className="min-h-[48px] rounded-xl border border-black/10 px-2 text-xs font-semibold hover:border-[#D95B3E] hover:text-[#D95B3E]"
              >
                + {sectionLabels[type]}
              </button>
            ))}
          </div>

          {sites.length > 0 && (
            <div className="mt-7 border-t border-black/10 pt-5">
              <p className="text-xs font-bold uppercase tracking-wider opacity-50">
                Saved webpages
              </p>

              <div className="mt-3 space-y-2">
                {sites.map((site) => (
                  <div
                    key={site.id}
                    className="flex min-h-[48px] items-center rounded-xl bg-stone-100 px-3"
                  >
                    <Link
                      href={`/sites/${site.id}`}
                      className="min-w-0 flex-1 truncate text-sm font-semibold hover:text-[#D95B3E]"
                    >
                      {site.name}
                    </Link>

                    <button
                      onClick={() =>
                        router.push(
                          `/sites/${site.id}/edit`
                        )
                      }
                      className="ml-2 min-h-[40px] px-2 text-xs font-semibold opacity-50 hover:opacity-100"
                    >
                      Edit
                    </button>

                    <button
                      aria-label={`Delete ${site.name}`}
                      onClick={() =>
                        void removePage(
                          site.id,
                          site.name
                        )
                      }
                      className="min-h-[40px] px-2 text-xs font-bold text-red-600"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* LIVE PREVIEW */}

        <section className="col-span-1 h-[calc(100vh-280px)] min-h-0 min-w-0 w-full overflow-hidden rounded-[2rem] bg-white p-2 shadow-sm sm:col-span-1 sm:min-h-[720px] sm:h-auto sm:p-5 md:min-h-0 md:p-9">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#D95B3E]">
                Live canvas
              </p>

              <h2 className="mt-1 text-2xl font-bold">
                {siteName}
              </h2>
            </div>

            <span className="rounded-full bg-stone-100 px-3 py-2 text-xs font-medium">
              Responsive preview enabled
            </span>
          </div>

          <div
            data-live-preview-scroll
            className="h-full min-h-0 overflow-y-scroll overscroll-y-contain rounded-3xl border border-black/10 bg-[#F8F7F2] p-1.5 shadow-inner sm:min-h-[640px] sm:p-4 md:min-h-0 md:p-7"
          >
            <div
              className="mx-auto w-full origin-top [zoom:0.38] sm:[zoom:0.45] md:[zoom:0.94]"
            >
              <Preview config={config} />
            </div>
          </div>
        </section>

        {/* RIGHT EDITOR */}

        <aside className="col-span-1 h-[calc(100vh-280px)] min-h-0 w-full min-w-0 space-y-5 overflow-y-scroll overscroll-y-contain pb-2 sm:col-span-1 sm:min-h-[720px] sm:h-auto lg:min-h-0">
          <Panel title="Branding" tone="branding" className="h-[560px] overflow-y-auto">
            <ColorField
              label="Primary color"
              value={config.brand.primary}
              onChange={(value) =>
                patchBrand("primary", value)
              }
            />

            <ColorField
              label="Page background"
              value={config.brand.background}
              onChange={(value) =>
                patchBrand("background", value)
              }
            />

            <TextField
              label="Logo text"
              value={
                config.brand.logoText ??
                "FitCoach"
              }
              onChange={(value) =>
                patchBrand("logoText", value)
              }
            />

            <MediaField
              label="Logo image"
              accept="image/*"
              value={config.brand.logoImage}
              onUploaded={(url) => patchBrand("logoImage", url)}
              onRemove={() => patchBrand("logoImage", "")}
            />

            <MediaField
              label="Navigation background image"
              accept="image/*"
              value={config.brand.navigationBackgroundImage}
              onUploaded={(url) =>
                patchBrand("navigationBackgroundImage", url)
              }
              onRemove={() =>
                patchBrand("navigationBackgroundImage", "")
              }
            />

            <MediaField
              label="Whole-page background image"
              accept="image/*"
              value={config.brand.backgroundImage}
              onUploaded={(url) =>
                patchBrand("backgroundImage", url)
              }
              onRemove={() =>
                patchBrand("backgroundImage", "")
              }
            />

            <label className="mt-4 block text-sm font-semibold">
              Heading font

              <select
                value={
                  config.brand.headingFont ??
                  "sans"
                }
                onChange={(event) =>
                  patchBrand(
                    "headingFont",
                    event.target.value
                  )
                }
                className="mt-2 min-h-[48px] w-full rounded-xl border border-black/10 bg-white px-3"
              >
                <option value="sans">
                  Sans serif
                </option>

                <option value="serif">
                  Serif
                </option>

                <option value="mono">
                  Mono
                </option>
              </select>
            </label>
          </Panel>

          <Panel title="Navigation (up to 7 links)" tone="navigation" className="h-[560px] overflow-y-auto">
            <p className="mt-1 text-xs leading-5 opacity-60">
              The logo appears on the left. Links
              have hover states and the menu opens
              on the right.
            </p>

            <div className="mt-3 space-y-3">
              {(
                config.brand.navigation ?? []
              ).map((item, index) => (
                <div
                  key={item.id ?? `navigation-item-${index}`}
                  className="rounded-xl bg-stone-50 p-3"
                >
                  <TextField
                    key={`navigation-label-${item.id ?? index}`}
                    label={`Link ${index + 1} label`}
                    value={item.label}
                    onChange={(value) =>
                      updateNavigation(
                        index,
                        "label",
                        value
                      )
                    }
                  />

                  <TextField
                    key={`navigation-url-${item.id ?? index}`}
                    label="Link URL"
                    value={item.href}
                    onChange={(value) =>
                      updateNavigation(
                        index,
                        "href",
                        value
                      )
                    }
                  />

                  <button
                    onClick={() =>
                      removeNavigation(index)
                    }
                    className="mt-2 min-h-[40px] text-xs font-bold text-red-700"
                  >
                    Remove link
                  </button>
                </div>
              ))}
            </div>

            <button
              disabled={
                (config.brand.navigation
                  ?.length ?? 0) >= 7
              }
              onClick={addNavigation}
              className="mt-4 min-h-[48px] w-full rounded-xl border border-black/10 text-sm font-bold disabled:opacity-40"
            >
              Add navigation link (
              {config.brand.navigation?.length ?? 0}
              /7)
            </button>
          </Panel>

          {active && (
            <Panel
              title={`${sectionLabels[active.type ?? "content"]} settings`}
            >
              <MediaField
                label="Section background image"
                accept="image/*"
                value={active.backgroundImage}
                onUploaded={(url) => {
                  explicitSectionBackgroundOverrides.current.add(
                    active.id
                  );
                  patchSection({
                    backgroundImage: url,
                  });
                }}
                onRemove={() => {
                  explicitSectionBackgroundOverrides.current.delete(
                    active.id
                  );
                  patchSection({
                    backgroundImage: undefined,
                  });
                }}
              />

              <TextField
                label="Eyebrow"
                value={
                  active.content.eyebrow ?? ""
                }
                onChange={(value) =>
                  patchContent(
                    "eyebrow",
                    value
                  )
                }
              />

              <TextField
                label="Headline"
                value={active.content.heading}
                onChange={(value) =>
                  patchContent(
                    "heading",
                    value
                  )
                }
              />

              <TextField
                label="Body copy"
                value={
                  active.content.body ?? ""
                }
                multiline
                onChange={(value) =>
                  patchContent(
                    "body",
                    value
                  )
                }
              />

              {active.type === "content" && (
                <Panel title="Content Element Text">
                  <p className="mt-1 text-xs leading-5 opacity-60">
                    Edit the content of every element that can be positioned
                    in the Content canvas. Changes appear in Live Canvas immediately.
                  </p>

                  <TextField
                    label="Eyebrow"
                    value={active.content.eyebrow ?? ""}
                    onChange={(value) => patchContent("eyebrow", value)}
                  />

                  <TextField
                    label="Headline"
                    value={active.content.heading}
                    onChange={(value) => patchContent("heading", value)}
                  />

                  <TextField
                    label="Body copy"
                    value={active.content.body ?? ""}
                    multiline
                    onChange={(value) => patchContent("body", value)}
                  />

                  <div className="mt-5 rounded-2xl border border-black/10 bg-stone-50 p-4">
                    <p className="text-sm font-bold">Bullets</p>
                    <div className="mt-3 space-y-3">
                      {(active.content.bullets ?? []).map((bullet, index) => (
                        <TextField
                          key={`content-bullet-${index}`}
                          label={`Bullet ${index + 1}`}
                          value={bullet}
                          onChange={(value) => {
                            const bullets = [...(active.content.bullets ?? [])];
                            bullets[index] = value;
                            patchSection({
                              content: { ...active.content, bullets },
                            });
                          }}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        patchSection({
                          content: {
                            ...active.content,
                            bullets: [
                              ...(active.content.bullets ?? []),
                              "New benefit",
                            ],
                          },
                        })
                      }
                      className="mt-3 min-h-[44px] w-full rounded-xl border border-black/10 text-xs font-bold"
                    >
                      + Add bullet
                    </button>
                  </div>

                  <div className="mt-5 rounded-2xl border border-black/10 bg-stone-50 p-4">
                    <p className="text-sm font-bold">Statistic</p>
                    <TextField
                      label="Value"
                      value={active.content.stat?.value ?? ""}
                      onChange={(value) =>
                        patchSection({
                          content: {
                            ...active.content,
                            stat: {
                              value,
                              label: active.content.stat?.label ?? "Result",
                            },
                          },
                        })
                      }
                    />
                    <TextField
                      label="Label"
                      value={active.content.stat?.label ?? ""}
                      onChange={(value) =>
                        patchSection({
                          content: {
                            ...active.content,
                            stat: {
                              value: active.content.stat?.value ?? "100%",
                              label: value,
                            },
                          },
                        })
                      }
                    />
                  </div>

                  <div className="mt-5 rounded-2xl border border-black/10 bg-stone-50 p-4">
                    <p className="text-sm font-bold">Cards</p>
                    <div className="mt-3 space-y-4">
                      {(active.content.cards ?? []).map((card, index) => (
                        <div
                          key={`content-card-editor-${index}`}
                          className="rounded-xl border border-black/10 bg-white p-3"
                        >
                          <TextField
                            label={`Card ${index + 1} title`}
                            value={card.title}
                            onChange={(value) => updateCard(index, "title", value)}
                          />
                          <TextField
                            label="Card text"
                            value={card.text}
                            multiline
                            onChange={(value) => updateCard(index, "text", value)}
                          />
                          <TextField
                            label="Card price / value"
                            value={card.price ?? ""}
                            onChange={(value) => updateCard(index, "price", value)}
                          />
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={addCard}
                      className="mt-3 min-h-[44px] w-full rounded-xl border border-black/10 text-xs font-bold"
                    >
                      + Add card
                    </button>
                  </div>
                </Panel>
              )}

              {(active.media || active.type === "content") && (
                <>
                  <MediaField
                    label="Section image or video"
                    accept="image/*,video/*"
                    value={active.media?.src ?? ""}
                    onUploaded={(url, kind) =>
                      patchSection({
                        media: {
                          ...(active.media ?? {
                            src: url,
                            kind,
                            alt: "",
                            aspect: "video",
                          }),
                          src: url,
                          kind,
                        },
                      })
                    }
                    onRemove={() =>
                      patchSection({ media: undefined })
                    }
                  />

                  <TextField
                    label="Media alt text"
                    value={
                      active.media?.alt ?? ""
                    }
                    onChange={(value) =>
                      patchSection({
                        media: active.media
                          ? { ...active.media, alt: value }
                          : undefined,
                      })
                    }
                  />
                </>
              )}

              {/* =====================================================
                  HERO VISUAL POSITION EDITOR
                  ===================================================== */}

              {active.type === "hero" && (
                <Panel title="Hero Visual Position">
                  <p className="mt-1 text-xs leading-5 opacity-60">
                    Position every Hero element independently.
                    X controls horizontal position and Y controls
                    vertical position.
                  </p>

                  <div className="mt-4 space-y-5">
                    <div className="rounded-2xl border border-black/10 bg-stone-50 p-4">
                      <p className="text-sm font-bold">
                        Hero section
                      </p>

                      <div className="mt-4">
                        <RangeField
                          label="Section height"
                          value={active.heroLayout?.height ?? 680}
                          min={420}
                          max={1400}
                          step={10}
                          suffix="px"
                          onChange={updateHeroHeight}
                        />
                      </div>
                    </div>

                    <div className="rounded-2xl border border-black/10 bg-stone-50 p-4">
                      <p className="text-sm font-bold">
                        Eyebrow
                      </p>

                      <div className="mt-4 space-y-4">
                        <RangeField
                          label="Horizontal position"
                          value={heroValue("eyebrow", "x", 22)}
                          onChange={(value) =>
                            updateHeroElement("eyebrow", "x", value)
                          }
                        />
                        <RangeField
                          label="Vertical position"
                          value={heroValue("eyebrow", "y", 18)}
                          onChange={(value) =>
                            updateHeroElement("eyebrow", "y", value)
                          }
                        />
                        <RangeField
                          label="Width"
                          value={heroValue("eyebrow", "width", 56)}
                          onChange={(value) =>
                            updateHeroElement("eyebrow", "width", value)
                          }
                        />
                      </div>
                    </div>

                    <div className="rounded-2xl border border-black/10 bg-stone-50 p-4">
                      <p className="text-sm font-bold">
                        Headline
                      </p>

                      <div className="mt-4 space-y-4">
                        <RangeField
                          label="Horizontal position"
                          value={heroValue("heading", "x", 28)}
                          onChange={(value) =>
                            updateHeroElement("heading", "x", value)
                          }
                        />
                        <RangeField
                          label="Vertical position"
                          value={heroValue("heading", "y", 40)}
                          onChange={(value) =>
                            updateHeroElement("heading", "y", value)
                          }
                        />
                        <RangeField
                          label="Width"
                          value={heroValue("heading", "width", 52)}
                          onChange={(value) =>
                            updateHeroElement("heading", "width", value)
                          }
                        />
                        <RangeField
                          label="Font size"
                          value={heroValue("heading", "fontSize", 64)}
                          min={16}
                          max={120}
                          step={1}
                          suffix="px"
                          onChange={(value) =>
                            updateHeroElement("heading", "fontSize", value)
                          }
                        />
                      </div>
                    </div>

                    <div className="rounded-2xl border border-black/10 bg-stone-50 p-4">
                      <p className="text-sm font-bold">
                        Body copy
                      </p>

                      <div className="mt-4 space-y-4">
                        <RangeField
                          label="Horizontal position"
                          value={heroValue("body", "x", 27)}
                          onChange={(value) =>
                            updateHeroElement("body", "x", value)
                          }
                        />
                        <RangeField
                          label="Vertical position"
                          value={heroValue("body", "y", 62)}
                          onChange={(value) =>
                            updateHeroElement("body", "y", value)
                          }
                        />
                        <RangeField
                          label="Width"
                          value={heroValue("body", "width", 46)}
                          onChange={(value) =>
                            updateHeroElement("body", "width", value)
                          }
                        />
                        <RangeField
                          label="Font size"
                          value={heroValue("body", "fontSize", 18)}
                          min={10}
                          max={60}
                          step={1}
                          suffix="px"
                          onChange={(value) =>
                            updateHeroElement("body", "fontSize", value)
                          }
                        />
                      </div>
                    </div>

                    <div className="rounded-2xl border border-black/10 bg-stone-50 p-4">
                      <p className="text-sm font-bold">
                        Image / Video
                      </p>

                      <div className="mt-4 space-y-4">
                        <RangeField
                          label="Horizontal position"
                          value={heroValue("media", "x", 76)}
                          onChange={(value) =>
                            updateHeroElement("media", "x", value)
                          }
                        />
                        <RangeField
                          label="Vertical position"
                          value={heroValue("media", "y", 50)}
                          onChange={(value) =>
                            updateHeroElement("media", "y", value)
                          }
                        />
                        <RangeField
                          label="Width"
                          value={heroValue("media", "width", 40)}
                          onChange={(value) =>
                            updateHeroElement("media", "width", value)
                          }
                        />
                        <RangeField
                          label="Height"
                          value={heroValue("media", "height", 70)}
                          min={10}
                          max={100}
                          step={1}
                          onChange={(value) =>
                            updateHeroElement("media", "height", value)
                          }
                        />
                      </div>
                    </div>

                    <div className="rounded-2xl border border-black/10 bg-stone-50 p-4">
                      <p className="text-sm font-bold">
                        Button group
                      </p>

                      <div className="mt-4 space-y-4">
                        <RangeField
                          label="Horizontal position"
                          value={heroValue("actions", "x", 25)}
                          onChange={(value) =>
                            updateHeroElement("actions", "x", value)
                          }
                        />
                        <RangeField
                          label="Vertical position"
                          value={heroValue("actions", "y", 78)}
                          onChange={(value) =>
                            updateHeroElement("actions", "y", value)
                          }
                        />
                        <RangeField
                          label="Width"
                          value={heroValue("actions", "width", 46)}
                          onChange={(value) =>
                            updateHeroElement("actions", "width", value)
                          }
                        />
                      </div>
                    </div>
                  </div>
                </Panel>
              )}

              {/* =====================================================
                  HERO BUTTON EDITOR
                  ===================================================== */}

              {/* =====================================================
                  CONTENT VISUAL POSITION EDITOR
                  ===================================================== */}

              {["content", "pricing", "testimonials", "faq"].includes(
                active.type ?? ""
              ) && (
                <Panel title="Content Visual Position">
                  <p className="mt-1 text-xs leading-5 opacity-60">
                    Position every Content element independently.
                    X controls horizontal position and Y controls
                    vertical position. Changes are reflected in the
                    Live Canvas immediately.
                  </p>

                  <div className="mt-4 space-y-5">
                    <div className="rounded-2xl border border-black/10 bg-stone-50 p-4">
                      <p className="text-sm font-bold">Content section</p>
                      <div className="mt-4">
                        <RangeField
                          label="Section height"
                          value={active.contentLayout?.height ?? 620}
                          min={420}
                          max={1400}
                          step={10}
                          suffix="px"
                          onChange={updateContentHeight}
                        />
                      </div>
                    </div>

                    {[
                      {
                        key: "eyebrow" as const,
                        label: "Eyebrow",
                        x: 20,
                        y: 17,
                        width: 55,
                      },
                      {
                        key: "heading" as const,
                        label: "Headline",
                        x: 25,
                        y: 35,
                        width: 48,
                        fontSize: 52,
                      },
                      {
                        key: "body" as const,
                        label: "Body copy",
                        x: 25,
                        y: 55,
                        width: 45,
                        fontSize: 18,
                      },
                      {
                        key: "bullets" as const,
                        label: "Bullets",
                        x: 25,
                        y: 73,
                        width: 45,
                      },
                      {
                        key: "actions" as const,
                        label: "Button group",
                        x: 25,
                        y: 88,
                        width: 45,
                      },
                      {
                        key: "media" as const,
                        label: "Image / Video",
                        x: 76,
                        y: 50,
                        width: 40,
                      },
                      {
                        key: "stat" as const,
                        label: "Statistic",
                        x: 25,
                        y: 84,
                        width: 40,
                      },
                      {
                        key: "cards" as const,
                        label: "Cards",
                        x: 75,
                        y: 82,
                        width: 42,
                      },
                    ].map((item) => (
                      <div
                        key={item.key}
                        className="rounded-2xl border border-black/10 bg-stone-50 p-4"
                      >
                        <p className="text-sm font-bold">{item.label}</p>

                        <div className="mt-4 space-y-4">
                          <RangeField
                            label="Horizontal position"
                            value={contentValue(
                              item.key,
                              "x",
                              item.x
                            )}
                            onChange={(value) =>
                              updateContentElement(
                                item.key,
                                "x",
                                value
                              )
                            }
                          />

                          <RangeField
                            label="Vertical position"
                            value={contentValue(
                              item.key,
                              "y",
                              item.y
                            )}
                            onChange={(value) =>
                              updateContentElement(
                                item.key,
                                "y",
                                value
                              )
                            }
                          />

                          <RangeField
                            label="Width"
                            value={contentValue(
                              item.key,
                              "width",
                              item.width
                            )}
                            onChange={(value) =>
                              updateContentElement(
                                item.key,
                                "width",
                                value
                              )
                            }
                          />

                          {item.fontSize !== undefined && (
                            <RangeField
                              label="Font size"
                              value={contentValue(
                                item.key,
                                "fontSize",
                                item.fontSize
                              )}
                              min={10}
                              max={120}
                              step={1}
                              suffix="px"
                              onChange={(value) =>
                                updateContentElement(
                                  item.key,
                                  "fontSize",
                                  value
                                )
                              }
                            />
                          )}

                          {item.key === "media" && (
                            <RangeField
                              label="Height"
                              value={contentValue(
                                item.key,
                                "height",
                                70
                              )}
                              min={10}
                              max={100}
                              step={1}
                              suffix="%"
                              onChange={(value) =>
                                updateContentElement(
                                  item.key,
                                  "height",
                                  value
                                )
                              }
                            />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </Panel>
              )}

              {(active.type === "hero" || active.type === "content") && (
                <Panel title={`${active.type === "content" ? "Content" : "Hero"} Buttons`}>
                  <p className="mt-1 text-xs leading-5 opacity-60">
                    Add one or more buttons and customize each button independently.
                  </p>

                  <div className="mt-4 space-y-4">
                    {(
                      active.content.actions ??
                      []
                    ).map(
                      (
                        action: ActionNode,
                        index
                      ) => (
                        <div
                          key={`${action.label}-${index}`}
                          className="rounded-2xl border border-black/10 bg-stone-50 p-4"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <p className="text-sm font-bold">
                                Button{" "}
                                {index + 1}
                              </p>

                              <p className="mt-1 text-xs opacity-50">
                                {action.position
                                  ? "Free positioned"
                                  : "Normal position"}
                              </p>
                            </div>

                            <button
                              onClick={() =>
                                removeAction(
                                  index
                                )
                              }
                              className="min-h-[40px] px-2 text-xs font-bold text-red-700"
                            >
                              Remove
                            </button>
                          </div>

                          <TextField
                            label="Button text"
                            value={
                              action.label
                            }
                            onChange={(
                              value
                            ) =>
                              updateAction(
                                index,
                                "label",
                                value
                              )
                            }
                          />

                          <TextField
                            label="Button URL"
                            value={
                              action.href
                            }
                            onChange={(
                              value
                            ) =>
                              updateAction(
                                index,
                                "href",
                                value
                              )
                            }
                          />

                          {/* STYLE */}

                          <label className="mt-4 block text-sm font-semibold">
                            Button style

                            <select
                              value={
                                action.variant ??
                                "solid"
                              }
                              onChange={(
                                event
                              ) =>
                                updateAction(
                                  index,
                                  "variant",
                                  event
                                    .target
                                    .value
                                )
                              }
                              className="mt-2 min-h-[48px] w-full rounded-xl border border-black/10 bg-white px-3"
                            >
                              <option value="solid">
                                Solid
                              </option>

                              <option value="outline">
                                Outline
                              </option>

                              <option value="ghost">
                                Ghost
                              </option>
                            </select>
                          </label>

                          {/* SHAPE */}

                          <label className="mt-4 block text-sm font-semibold">
                            Button shape

                            <select
                              value={
                                action.shape ??
                                "pill"
                              }
                              onChange={(
                                event
                              ) =>
                                updateAction(
                                  index,
                                  "shape",
                                  event
                                    .target
                                    .value
                                )
                              }
                              className="mt-2 min-h-[48px] w-full rounded-xl border border-black/10 bg-white px-3"
                            >
                              <option value="pill">
                                Pill
                              </option>

                              <option value="rounded">
                                Rounded
                              </option>

                              <option value="soft">
                                Soft rounded
                              </option>

                              <option value="square">
                                Square
                              </option>

                              <option value="circle">
                                Circle
                              </option>
                            </select>
                          </label>

                          {/* SIZE */}

                          <label className="mt-4 block text-sm font-semibold">
                            Button size

                            <select
                              value={
                                action.size ??
                                "md"
                              }
                              onChange={(
                                event
                              ) =>
                                updateAction(
                                  index,
                                  "size",
                                  event
                                    .target
                                    .value
                                )
                              }
                              className="mt-2 min-h-[48px] w-full rounded-xl border border-black/10 bg-white px-3"
                            >
                              <option value="sm">
                                Small
                              </option>

                              <option value="md">
                                Medium
                              </option>

                              <option value="lg">
                                Large
                              </option>
                            </select>
                          </label>

                          {/* COLORS */}

                          <div className="mt-4 rounded-xl border border-black/10 bg-white p-3">
                            <p className="text-xs font-bold uppercase tracking-wider opacity-50">
                              Button colors
                            </p>

                            <ColorField
                              label="Background color"
                              value={
                                action.backgroundColor ??
                                (action.variant ===
                                "solid"
                                  ? config
                                      .brand
                                      .primary
                                  : "#FFFFFF")
                              }
                              onChange={(
                                value
                              ) =>
                                updateAction(
                                  index,
                                  "backgroundColor",
                                  value
                                )
                              }
                            />

                            <ColorField
                              label="Text color"
                              value={
                                action.textColor ??
                                (action.variant ===
                                "solid"
                                  ? "#FFFFFF"
                                  : config
                                      .brand
                                      .foreground)
                              }
                              onChange={(
                                value
                              ) =>
                                updateAction(
                                  index,
                                  "textColor",
                                  value
                                )
                              }
                            />

                            <ColorField
                              label="Border color"
                              value={
                                action.borderColor ??
                                config.brand
                                  .primary
                              }
                              onChange={(
                                value
                              ) =>
                                updateAction(
                                  index,
                                  "borderColor",
                                  value
                                )
                              }
                            />
                          </div>

                          {/* POSITION */}

                          <div className="mt-4 rounded-xl border border-dashed border-black/15 bg-white p-3">
                            <label className="flex min-h-[44px] items-center gap-3 text-sm font-semibold">
                              <input
                                type="checkbox"
                                checked={Boolean(
                                  action.position
                                )}
                                onChange={(
                                  event
                                ) =>
                                  toggleActionPosition(
                                    index,
                                    event
                                      .target
                                      .checked
                                  )
                                }
                                className="h-4 w-4"
                              />

                              Free-position this button
                            </label>

                            {action.position && (
                              <div className="mt-4 space-y-4">
                                {/* X */}

                                <label className="block text-xs font-bold">
                                  <div className="flex justify-between">
                                    <span>
                                      Horizontal
                                      position
                                    </span>

                                    <span>
                                      {
                                        action
                                          .position
                                          .x
                                      }
                                      %
                                    </span>
                                  </div>

                                  <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    step="1"
                                    value={
                                      action
                                        .position
                                        .x
                                    }
                                    onChange={(
                                      event
                                    ) =>
                                      updateActionPosition(
                                        index,
                                        "x",
                                        Number(
                                          event
                                            .target
                                            .value
                                        )
                                      )
                                    }
                                    className="mt-3 w-full"
                                  />
                                </label>

                                {/* Y */}

                                <label className="block text-xs font-bold">
                                  <div className="flex justify-between">
                                    <span>
                                      Vertical
                                      position
                                    </span>

                                    <span>
                                      {
                                        action
                                          .position
                                          .y
                                      }
                                      %
                                    </span>
                                  </div>

                                  <input
                                    type="range"
                                    min="0"
                                    max="100"
                                    step="1"
                                    value={
                                      action
                                        .position
                                        .y
                                    }
                                    onChange={(
                                      event
                                    ) =>
                                      updateActionPosition(
                                        index,
                                        "y",
                                        Number(
                                          event
                                            .target
                                            .value
                                        )
                                      )
                                    }
                                    className="mt-3 w-full"
                                  />
                                </label>

                                <p className="text-[11px] leading-5 opacity-50">
                                  0% = top/left,
                                  50% = center,
                                  100% =
                                  bottom/right.
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    )}
                  </div>

                  <button
                    onClick={addAction}
                    className="mt-4 min-h-[48px] w-full rounded-xl bg-[#1C2922] text-sm font-bold text-white transition-colors hover:bg-[#2a3b32]"
                  >
                    + Add button
                  </button>
                </Panel>
              )}

              {/* BEFORE / AFTER */}

              {active.type === ("beforeAfter" as SectionType) && (
                <Panel title="Before / After Visual Position">
                  <p className="mt-1 text-xs leading-5 opacity-60">
                    Position the heading, description, card area and
                    navigation independently. Every change updates the
                    Live Canvas immediately.
                  </p>

                  <div className="mt-4 space-y-4">
                    <RangeField
                      label="Section height"
                      value={active.beforeAfterLayout?.height ?? 760}
                      min={520}
                      max={1600}
                      step={10}
                      suffix="px"
                      onChange={(value) =>
                        patchSection({
                          beforeAfterLayout: {
                            ...(active.beforeAfterLayout ?? {}),
                            height: value,
                          } as BeforeAfterLayoutConfig,
                        })
                      }
                    />

                    {[
                      { key: "eyebrow" as const, label: "Eyebrow", x: 50, y: 10, width: 70 },
                      { key: "heading" as const, label: "Headline", x: 50, y: 18, width: 70, fontSize: 42 },
                      { key: "body" as const, label: "Body copy", x: 50, y: 29, width: 65, fontSize: 16 },
                      { key: "cards" as const, label: "Cards", x: 50, y: 64, width: 92 },
                      { key: "controls" as const, label: "Scroll controls", x: 50, y: 92, width: 30 },
                    ].map((item) => {
                      const position =
                        active.beforeAfterLayout?.[item.key];

                      return (
                        <div
                          key={item.key}
                          className="rounded-2xl border border-black/10 bg-stone-50 p-4"
                        >
                          <p className="text-sm font-bold">{item.label}</p>

                          <RangeField
                            label="Horizontal position"
                            value={position?.x ?? item.x}
                            onChange={(value) =>
                              patchSection({
                                beforeAfterLayout: {
                                  ...(active.beforeAfterLayout ?? {}),
                                  [item.key]: {
                                    ...(position ?? {}),
                                    x: value,
                                  },
                                } as BeforeAfterLayoutConfig,
                              })
                            }
                          />

                          <RangeField
                            label="Vertical position"
                            value={position?.y ?? item.y}
                            onChange={(value) =>
                              patchSection({
                                beforeAfterLayout: {
                                  ...(active.beforeAfterLayout ?? {}),
                                  [item.key]: {
                                    ...(position ?? {}),
                                    y: value,
                                  },
                                } as BeforeAfterLayoutConfig,
                              })
                            }
                          />

                          <RangeField
                            label="Width"
                            value={position?.width ?? item.width}
                            onChange={(value) =>
                              patchSection({
                                beforeAfterLayout: {
                                  ...(active.beforeAfterLayout ?? {}),
                                  [item.key]: {
                                    ...(position ?? {}),
                                    width: value,
                                  },
                                } as BeforeAfterLayoutConfig,
                              })
                            }
                          />

                          {item.fontSize !== undefined && (
                            <RangeField
                              label="Font size"
                              value={position?.fontSize ?? item.fontSize}
                              min={10}
                              max={120}
                              step={1}
                              suffix="px"
                              onChange={(value) =>
                                patchSection({
                                  beforeAfterLayout: {
                                    ...(active.beforeAfterLayout ?? {}),
                                    [item.key]: {
                                      ...(position ?? {}),
                                      fontSize: value,
                                    },
                                  } as BeforeAfterLayoutConfig,
                                })
                              }
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </Panel>
              )}

              {active.type === ("beforeAfter" as SectionType) && (
                <Panel title="Before / After Cards">
                  <p className="mt-1 text-xs leading-5 opacity-60">
                    Create as many transformation cards as you need.
                    Every card has a separate Before image, After image,
                    header and description.
                  </p>

                  <div className="mt-4 space-y-5">
                    {(active.content.beforeAfterCards ?? []).map(
                      (card, index) => {
                        const updateBeforeAfterCard = (
                          patch: Partial<BeforeAfterCard>
                        ) => {
                          const cards = [
                            ...(active.content.beforeAfterCards ?? []),
                          ];
                          cards[index] = {
                            ...cards[index],
                            ...patch,
                          };
                          patchSection({
                            content: {
                              ...active.content,
                              beforeAfterCards: cards,
                            },
                          });
                        };

                        return (
                          <div
                            key={card.id ?? `before-after-${index}`}
                            className="rounded-2xl border border-black/10 bg-stone-50 p-4"
                          >
                            <div className="flex items-center justify-between gap-3">
                              <p className="text-sm font-bold">
                                Card {index + 1}
                              </p>

                              <button
                                type="button"
                                onClick={() => {
                                  const cards = [
                                    ...(active.content.beforeAfterCards ?? []),
                                  ];
                                  cards.splice(index, 1);
                                  patchSection({
                                    content: {
                                      ...active.content,
                                      beforeAfterCards: cards,
                                    },
                                  });
                                }}
                                className="rounded-lg px-2 py-1 text-xs font-bold text-red-600"
                              >
                                Remove
                              </button>
                            </div>

                            <TextField
                              label="Header"
                              value={card.title}
                              onChange={(value) =>
                                updateBeforeAfterCard({
                                  title: value,
                                })
                              }
                            />

                            <TextField
                              label="Content"
                              value={card.text}
                              multiline
                              onChange={(value) =>
                                updateBeforeAfterCard({
                                  text: value,
                                })
                              }
                            />

                            <div className="mt-4 rounded-xl border border-black/10 bg-white p-3">
                              <p className="text-xs font-bold uppercase tracking-wider opacity-60">
                                Before image
                              </p>

                              <div className="mt-2">
                                <MediaField
                                  label="Upload Before image"
                                  accept="image/*"
                                  value={card.before?.src ?? ""}
                                  onUploaded={(url, kind) =>
                                    updateBeforeAfterCard({
                                      before: {
                                        ...(card.before ?? {
                                          src: url,
                                          alt: "Before transformation",
                                          aspect: "portrait",
                                        }),
                                        src: url,
                                        kind,
                                      },
                                    })
                                  }
                                  onRemove={() =>
                                    updateBeforeAfterCard({
                                      before: undefined,
                                    })
                                  }
                                />
                              </div>

                              <TextField
                                label="Before image alt text"
                                value={card.before?.alt ?? ""}
                                onChange={(value) =>
                                  updateBeforeAfterCard({
                                    before: {
                                      ...(card.before ?? {
                                        src: "",
                                        kind: "image",
                                        aspect: "portrait",
                                      }),
                                      alt: value,
                                    },
                                  })
                                }
                              />
                            </div>

                            <div className="mt-4 rounded-xl border border-black/10 bg-white p-3">
                              <p className="text-xs font-bold uppercase tracking-wider opacity-60">
                                After image
                              </p>

                              <div className="mt-2">
                                <MediaField
                                  label="Upload After image"
                                  accept="image/*"
                                  value={card.after?.src ?? ""}
                                  onUploaded={(url, kind) =>
                                    updateBeforeAfterCard({
                                      after: {
                                        ...(card.after ?? {
                                          src: url,
                                          alt: "After transformation",
                                          aspect: "portrait",
                                        }),
                                        src: url,
                                        kind,
                                      },
                                    })
                                  }
                                  onRemove={() =>
                                    updateBeforeAfterCard({
                                      after: undefined,
                                    })
                                  }
                                />
                              </div>

                              <TextField
                                label="After image alt text"
                                value={card.after?.alt ?? ""}
                                onChange={(value) =>
                                  updateBeforeAfterCard({
                                    after: {
                                      ...(card.after ?? {
                                        src: "",
                                        kind: "image",
                                        aspect: "portrait",
                                      }),
                                      alt: value,
                                    },
                                  })
                                }
                              />
                            </div>
                          </div>
                        );
                      }
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const nextCard: BeforeAfterCard = {
                        id: `result-${Date.now()}`,
                        title: "New transformation",
                        text: "Describe the member's result.",
                        before: {
                          src: "",
                          alt: "Before transformation",
                          kind: "image",
                          aspect: "portrait",
                        },
                        after: {
                          src: "",
                          alt: "After transformation",
                          kind: "image",
                          aspect: "portrait",
                        },
                      };

                      patchSection({
                        content: {
                          ...active.content,
                          beforeAfterCards: [
                            ...(active.content.beforeAfterCards ?? []),
                            nextCard,
                          ],
                        },
                      });
                    }}
                    className="mt-4 min-h-[48px] w-full rounded-xl bg-[#1C2922] text-sm font-bold text-white"
                  >
                    + Add transformation card
                  </button>
                </Panel>
              )}

              {active.type === ("beforeAfter" as SectionType) && (

                <label className="mt-4 block text-sm font-semibold">
                  Results display

                  <select
                    value={
                      active.content
                        .beforeAfterStyle ??
                      "grid"
                    }
                    onChange={(event) =>
                      patchSection({
                        content: {
                          ...active.content,
                          beforeAfterStyle:
                            event.target
                              .value as
                              | "grid"
                              | "slider"
                              | "infiniteScroll",
                        },
                      })
                    }
                    className="mt-2 min-h-[48px] w-full rounded-xl border border-black/10 bg-white px-3"
                  >
                    <option value="grid">
                      Transformation grid
                    </option>

                    <option value="slider">
                      Before / after slider
                    </option>

                    <option value="infiniteScroll">
                      Infinite scroll
                    </option>
                  </select>
                </label>
              )}

              {/* SECTION CONTROLS */}

              <div className="mt-5 grid grid-cols-2 gap-2">
                <button
                  onClick={() =>
                    patchSection({
                      isHidden:
                        !active.isHidden,
                    })
                  }
                  className="min-h-[48px] rounded-xl bg-stone-100 text-sm font-bold"
                >
                  {active.isHidden
                    ? "Show"
                    : "Hide"}
                </button>

                <button
                  onClick={() => {
                    const next = {
                      ...clone(active),
                      id: `${active.id}-copy-${Date.now()}`,
                    };

                    setConfig((current) => ({
                      ...current,
                      sections: [
                        ...current.sections,
                        next,
                      ],
                    }));

                    setActiveId(next.id);
                  }}
                  className="min-h-[48px] rounded-xl bg-stone-100 text-sm font-bold"
                >
                  Duplicate
                </button>

                <button
                  onClick={() => move(-1)}
                  className="min-h-[48px] rounded-xl border border-black/10 text-sm font-bold"
                >
                  Move up
                </button>

                <button
                  onClick={() => move(1)}
                  className="min-h-[48px] rounded-xl border border-black/10 text-sm font-bold"
                >
                  Move down
                </button>

                <button
                  onClick={() => {
                    setConfig((current) => ({
                      ...current,
                      sections:
                        current.sections.filter(
                          (section) =>
                            section.id !==
                            activeId
                        ),
                    }));

                    setActiveId(
                      config.sections.find(
                        (section) =>
                          section.id !==
                          activeId
                      )?.id ?? ""
                    );
                  }}
                  className="col-span-2 min-h-[48px] rounded-xl border border-red-200 text-sm font-bold text-red-600"
                >
                  Remove section
                </button>
              </div>
            </Panel>
          )}
        </aside>
      </div>

      {!isSupabaseConfigured && (
        <div
          role="alert"
          className="fixed bottom-4 left-4 z-50 max-w-md rounded-2xl bg-amber-700 px-5 py-4 text-sm font-medium text-white shadow-xl"
        >
          Supabase is not configured. Add the
          public URL and anon key to .env.local,
          then restart.
        </div>
      )}

      {storageError && (
        <div
          role="alert"
          className="fixed bottom-4 left-4 z-50 max-w-md rounded-2xl bg-red-700 px-5 py-4 text-sm font-medium text-white shadow-xl"
        >
          {storageError}
        </div>
      )}


<style jsx>{`
  [data-live-preview-scroll] {
    scrollbar-width: auto;
    scrollbar-color: rgb(100 116 139) rgb(226 232 240);
  }

  [data-live-preview-scroll]::-webkit-scrollbar {
    width: 10px;
  }

  [data-live-preview-scroll]::-webkit-scrollbar-track {
    background: rgb(226 232 240);
    border-radius: 999px;
  }

  [data-live-preview-scroll]::-webkit-scrollbar-thumb {
    background: rgb(100 116 139);
    border-radius: 999px;
    border: 2px solid rgb(226 232 240);
  }

  [data-live-preview-scroll]::-webkit-scrollbar-thumb:hover {
    background: rgb(71 85 105);
  }
`}</style>

      {storageNotice && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 max-w-md rounded-2xl bg-emerald-700 px-5 py-4 text-sm font-medium text-white shadow-xl"
        >
          {storageNotice}
        </div>
      )}
    </main>
  );
}

/*
 * ============================================================
 * PREVIEW
 * ============================================================
 */

const previewSpacingValue = (value?: FitnessSection["paddingTop"] | FitnessSection["paddingBottom"]) => {
  switch (value) {
    case "sm":
      return "1.5rem";
    case "md":
      return "2rem";
    case "lg":
      return "3rem";
    case "xl":
      return "5rem";
    default:
      return "2.5rem";
  }
};

const previewFontFamily = (font?: FitnessPageConfig["brand"]["headingFont"]) => {
  switch (font) {
    case "serif":
      return "Georgia, ui-serif, serif";
    case "mono":
      return "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
    default:
      return "ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  }
};

function hasMediaSource(value: string | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function PreviewMedia({
  media,
  fit = "cover",
}: {
  media: NonNullable<FitnessSection["media"]>;
  fit?: "cover" | "contain";
}) {
  const transparent =
    media.transparent ||
    /\.png(?:\?.*)?$/i.test(media.src);

  if (
    media.kind === "video" ||
    /\.(mp4|webm|ogg|mov)(?:\?.*)?$/i.test(
      media.src
    )
  ) {
    return (
      <video
        controls
        className={`h-full w-full object-${fit}`}
      >
        <source src={media.src} />
      </video>
    );
  }

  return (
    <img
      src={media.src}
      alt={media.alt}
      className={`h-full w-full ${
        transparent
          ? "object-contain"
          : `object-${fit}`
      }`}
      style={{
        objectPosition: media.focalPoint ?? "center",
      }}
    />
  );
}

function PreviewAction({
  action,
  primary,
  foreground,
}: {
  action: ActionNode;
  primary: string;
  foreground: string;
}) {
  const variant = action.variant ?? "solid";
  const shape = action.shape ?? "pill";
  const size = action.size ?? "md";

  const shapeClass = {
    pill: "rounded-full",
    rounded: "rounded-2xl",
    soft: "rounded-lg",
    square: "rounded-none",
    circle:
      "aspect-square rounded-full px-0",
  }[shape];

  const sizeClass = {
    sm: "min-h-[32px] px-3 text-[10px]",
    md: "min-h-[38px] px-4 text-[11px]",
    lg: "min-h-[46px] px-5 text-xs",
  }[size];

  const style = {
    backgroundColor:
      action.backgroundColor ??
      (variant === "solid"
        ? primary
        : "transparent"),

    color:
      action.textColor ??
      (variant === "solid"
        ? "#FFFFFF"
        : variant === "outline"
          ? primary
          : foreground),

    borderColor:
      action.borderColor ??
      (variant === "outline"
        ? primary
        : "transparent"),
  };

  return (
    <span
      className={[
        "inline-flex",
        "min-w-[40px]",
        "items-center",
        "justify-center",
        "border",
        "font-bold",
        shapeClass,
        sizeClass,
      ].join(" ")}
      style={style}
    >
      {action.label}
    </span>
  );
}

function Preview({
  config,
}: {
  config: FitnessPageConfig;
}) {
  const navigation = (
    config.brand.navigation ?? []
  ).slice(0, 7);

  return (
    <div
      style={{
        backgroundColor: config.brand.background,
        backgroundImage: config.brand.backgroundImage
          ? `url("${config.brand.backgroundImage}")`
          : undefined,
        backgroundSize: "cover",
        backgroundPosition: "center",
        color: config.brand.foreground,
        boxSizing: "border-box",
      }}
      className="overflow-hidden rounded-2xl"
      data-preview-root
    >
      {/* NAVIGATION */}
      <div
        className="sticky top-3 z-50 mx-3 flex min-h-[58px] items-center justify-between rounded-2xl border border-white/20 px-5 text-xs font-bold shadow-lg backdrop-blur-md"
        style={{
          backgroundColor: hasMediaSource(
            config.brand.navigationBackgroundImage
          )
            ? "rgb(255 255 255 / 0.22)"
            : "rgb(255 255 255 / 0.16)",
          backgroundImage: hasMediaSource(
            config.brand.navigationBackgroundImage
          )
            ? `url("${config.brand.navigationBackgroundImage.replaceAll('"', '\\"')}")`
            : undefined,
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        <span className="flex items-center gap-2">
          {hasMediaSource(config.brand.logoImage) && (
            <img
              src={config.brand.logoImage}
              alt="Logo"
              className="h-7 w-7 object-contain"
            />
          )}

          {config.brand.logoText ?? "FitCoach"}
        </span>

        <div className="hidden gap-3 md:flex">
          {navigation.map((item) => (
            <span
              key={`${item.label}-${item.href}`}
              className="rounded-full px-2 py-1 hover:bg-black/10"
            >
              {item.label}
            </span>
          ))}
        </div>

        <span
          style={{
            color: config.brand.primary,
          }}
        >
          ☰
        </span>
      </div>

      {/* SECTIONS */}
      {config.sections
        .filter((section) => !section.isHidden)
        .map((section) => {
          if (section.type === ("hero" as SectionType)) {
            return (
              <LiveHeroPreview
  key={section.id}
  section={section}
  primary={config.brand.primary}
  foreground={config.brand.foreground}
  headingFont={config.brand.headingFont}
/>
            );
          }

          if (section.type === "content") {
            return (
              <LiveContentPreview
                key={section.id}
                section={section}
                primary={config.brand.primary}
                foreground={config.brand.foreground}
                headingFont={config.brand.headingFont}
              />
            );
          }

          if (section.type === ("beforeAfter" as SectionType)) {
            return (
              <LiveBeforeAfterPreview
                key={section.id}
                section={section}
                primary={config.brand.primary}
                backgroundImage={config.brand.backgroundImage}
              />
            );
          }

          if (
            section.type === "pricing" ||
            section.type === "testimonials" ||
            section.type === "faq"
          ) {
            return (
              <LiveSpecialPreview
                key={section.id}
                section={section}
                primary={config.brand.primary}
                foreground={config.brand.foreground}
                headingFont={config.brand.headingFont}
              />
            );
          }

          const normalActions: ActionNode[] = (
            section.content.actions ?? []
          ).filter(
            (action: ActionNode) => !action.position
          );

          return (
            <div key={section.id} className="w-full">
              {section.content.eyebrow ? (
                <p
                  className="text-xs font-bold uppercase tracking-widest"
                  style={{ color: config.brand.primary }}
                >
                  {section.content.eyebrow}
                </p>
              ) : null}

              <h3
                className="mt-3 text-2xl font-bold leading-tight"
                style={{
                  fontFamily: previewFontFamily(
                    config.brand.headingFont
                  ),
                }}
              >
                {section.content.heading}
              </h3>

              {section.content.body ? (
                <p className="mt-3 text-sm leading-6 opacity-70">
                  {section.content.body}
                </p>
              ) : null}

              {normalActions.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-2">
                  {normalActions.map((action: ActionNode, index: number) => (
                    <PreviewAction
                      key={`${action.label}-${index}`}
                      action={action}
                      primary={config.brand.primary}
                      foreground={config.brand.foreground}
                    />
                  ))}
                </div>
              )}
            </div>
          )

        })}
    </div>
  );
}


function LiveBeforeAfterPreview({
  section,
  primary,
  backgroundImage,
}: {
  section: FitnessSection;
  primary: string;
  backgroundImage?: string;
}) {
  type TransformationCard = NonNullable<
    FitnessSection["content"]["beforeAfterCards"]
  >[number];

  const cards: TransformationCard[] =
    section.content.beforeAfterCards ?? [];

  const mode =
    section.content.beforeAfterStyle === "infiniteScroll"
      ? "infiniteScroll"
      : "grid";

  const [showAll, setShowAll] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const autoFrame = useRef<number | null>(null);
  const resumeTimer = useRef<number | null>(null);

  const stopAuto = () => {
    if (autoFrame.current !== null) {
      cancelAnimationFrame(autoFrame.current);
      autoFrame.current = null;
    }

    if (resumeTimer.current !== null) {
      window.clearTimeout(resumeTimer.current);
    }

    resumeTimer.current = window.setTimeout(() => {
      startAuto();
    }, 1200);
  };

  const normalize = () => {
    const node = scrollRef.current;
    if (!node || cards.length < 2) return;

    const segment = node.scrollWidth / 3;
    if (segment <= 0) return;

    if (node.scrollLeft < segment * 0.2) {
      node.scrollLeft += segment;
    } else if (node.scrollLeft > segment * 1.8) {
      node.scrollLeft -= segment;
    }
  };

  const startAuto = () => {
    if (
      mode !== "infiniteScroll" ||
      cards.length < 2 ||
      autoFrame.current !== null
    ) {
      return;
    }

    const tick = () => {
      const node = scrollRef.current;
      if (!node) {
        autoFrame.current = null;
        return;
      }

      node.scrollLeft += 0.5;
      normalize();
      autoFrame.current = requestAnimationFrame(tick);
    };

    autoFrame.current = requestAnimationFrame(tick);
  };

  const move = (direction: "left" | "right") => {
    const node = scrollRef.current;
    if (!node) return;

    stopAuto();

    const card = node.querySelector<HTMLElement>(
      "[data-before-after-card]"
    );

    const step = card
      ? card.offsetWidth + 20
      : 260;

    node.scrollTo({
      left:
        node.scrollLeft +
        (direction === "right" ? step : -step),
      behavior: "smooth",
    });

    window.setTimeout(normalize, 500);
  };

  useEffect(() => {
    setShowAll(false);
  }, [cards.length]);

  useEffect(() => {
    if (
      mode !== "infiniteScroll" ||
      cards.length < 2
    ) {
      return;
    }

    const node = scrollRef.current;
    if (!node) return;

    const frame = requestAnimationFrame(() => {
      const segment = node.scrollWidth / 3;

      if (segment > 0) {
        node.scrollLeft = segment;
      }

      startAuto();
    });

    const onWheel = () => stopAuto();
    const onTouch = () => stopAuto();
    const onScroll = () => normalize();

    node.addEventListener("wheel", onWheel, {
      passive: true,
    });
    node.addEventListener("touchstart", onTouch, {
      passive: true,
    });
    node.addEventListener("scroll", onScroll, {
      passive: true,
    });

    return () => {
      cancelAnimationFrame(frame);

      if (autoFrame.current !== null) {
        cancelAnimationFrame(autoFrame.current);
        autoFrame.current = null;
      }

      if (resumeTimer.current !== null) {
        window.clearTimeout(resumeTimer.current);
        resumeTimer.current = null;
      }

      node.removeEventListener("wheel", onWheel);
      node.removeEventListener("touchstart", onTouch);
      node.removeEventListener("scroll", onScroll);
    };
  }, [mode, cards.length]);

  const renderCard = (
    card: TransformationCard,
    index: number
  ) => (
    <article
      key={`${card.id ?? "card"}-${index}`}
      data-before-after-card
      className="min-w-0 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-black/5"
    >
      <div className="grid grid-cols-2 gap-px bg-black/10">
        <div className="relative aspect-[4/5] overflow-hidden bg-stone-100">
          {card.before?.src ? (
            <PreviewMedia media={card.before} />
          ) : (
            <div className="grid h-full place-items-center text-[9px] font-bold uppercase opacity-40">
              Before
            </div>
          )}
          <span className="absolute left-1 top-1 rounded-full bg-black/70 px-1.5 py-0.5 text-[8px] font-bold text-white">
            Before
          </span>
        </div>

        <div className="relative aspect-[4/5] overflow-hidden bg-stone-100">
          {card.after?.src ? (
            <PreviewMedia media={card.after} />
          ) : (
            <div className="grid h-full place-items-center text-[9px] font-bold uppercase opacity-40">
              After
            </div>
          )}
          <span
            className="absolute right-1 top-1 rounded-full px-1.5 py-0.5 text-[8px] font-bold text-white"
            style={{ backgroundColor: primary }}
          >
            After
          </span>
        </div>
      </div>

      <div className="p-3">
        <p
          className="text-[8px] font-bold uppercase tracking-wider"
          style={{ color: primary }}
        >
          Transformation {index + 1}
        </p>
        <h3 className="mt-1 text-sm font-bold">
          {card.title}
        </h3>
        {card.text ? (
          <p className="mt-1 text-[10px] leading-4 opacity-65">
            {card.text}
          </p>
        ) : null}
      </div>
    </article>
  );

const sectionBackgroundStyle: React.CSSProperties = {
  background: section.background,
  backgroundImage: ((section.backgroundImage ?? backgroundImage) ?? backgroundImage)
    ? `linear-gradient(rgb(255 255 255 / 0.72), rgb(255 255 255 / 0.72)), url("${(section.backgroundImage ?? backgroundImage) ?? backgroundImage}")`
    : undefined,
  backgroundSize: "cover",
  backgroundPosition: "center",
};

  if (mode === "grid") {
    const visibleCards = showAll
      ? cards
      : cards.slice(0, 5);

    return (
      <section
        className="w-full border-t border-black/5"
        style={{
          ...sectionBackgroundStyle,
          paddingTop: previewSpacingValue(section.paddingTop),
          paddingBottom: previewSpacingValue(section.paddingBottom),
        }}
      >
        <div className="mx-auto mb-8 max-w-3xl text-center">
          {section.content.eyebrow ? (
            <p
              className="text-[9px] font-bold uppercase tracking-widest"
              style={{ color: primary }}
            >
              {section.content.eyebrow}
            </p>
          ) : null}

          <h2 className="mt-2 text-3xl font-bold leading-tight">
            {section.content.heading}
          </h2>

          {section.content.body ? (
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 opacity-65">
              {section.content.body}
            </p>
          ) : null}
        </div>

        <div className="mx-auto w-[92%]">
          <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {visibleCards.map(
              (
                card: TransformationCard,
                index: number
              ) => renderCard(card, index)
            )}
          </div>

          {!showAll && cards.length > 5 ? (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll(true)}
                className="rounded-full px-6 py-3 text-xs font-bold text-white shadow-sm"
                style={{ backgroundColor: primary }}
              >
                View All
              </button>
            </div>
          ) : null}
        </div>
      </section>
    );
  }

  const repeatedCards =
    cards.length > 1
      ? [...cards, ...cards, ...cards]
      : cards;

  return (
    <section
      className="w-full border-t border-black/5"
      style={{
        ...sectionBackgroundStyle,
        paddingTop: previewSpacingValue(section.paddingTop),
        paddingBottom: previewSpacingValue(section.paddingBottom),
      }}
    >
      <div className="mx-auto mb-8 max-w-3xl text-center">
        {section.content.eyebrow ? (
          <p
            className="text-[9px] font-bold uppercase tracking-widest"
            style={{ color: primary }}
          >
            {section.content.eyebrow}
          </p>
        ) : null}

        <h2 className="mt-2 text-3xl font-bold leading-tight">
          {section.content.heading}
        </h2>

        {section.content.body ? (
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 opacity-65">
            {section.content.body}
          </p>
        ) : null}
      </div>

      <div className="relative mx-auto w-[92%]">
        {cards.length > 1 ? (
          <>
            <button
              type="button"
              aria-label="Scroll transformations left"
              onClick={() => move("left")}
              className="absolute -left-5 top-1/2 z-50 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white text-lg font-bold shadow-xl ring-1 ring-black/10"
            >
              ←
            </button>

            <button
              type="button"
              aria-label="Scroll transformations right"
              onClick={() => move("right")}
              className="absolute -right-5 top-1/2 z-50 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white text-lg font-bold shadow-xl ring-1 ring-black/10"
            >
              →
            </button>
          </>
        ) : null}

        <div
          ref={scrollRef}
          className="flex gap-5 overflow-x-auto px-8 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          onMouseEnter={stopAuto}
          onMouseLeave={startAuto}
        >
          {repeatedCards.map(
            (
              card: TransformationCard,
              index: number
            ) => (
              <div
                key={`${card.id ?? "card"}-carousel-${index}`}
                className="w-[240px] shrink-0"
              >
                {renderCard(
                  card,
                  index %
                    Math.max(cards.length, 1)
                )}
              </div>
            )
          )}
        </div>
      </div>
    </section>
  );
}



function LiveSpecialPreview({
  section,
  primary,
  foreground,
  headingFont,
  backgroundImage,
}: {
  section: FitnessSection;
  primary: string;
  foreground: string;
  headingFont?: FitnessPageConfig["brand"]["headingFont"];
  backgroundImage?: string;
}) {
  const content = section.content;
  const layout = section.contentLayout ?? {};
  const height = Math.max(
    420,
    Math.min(1400, layout.height ?? 620)
  );

  const styleFor = (
    element:
      | "eyebrow"
      | "heading"
      | "body"
      | "actions"
      | "cards",
    defaults: {
      x: number;
      y: number;
      width?: number;
      fontSize?: number;
    }
  ): React.CSSProperties => {
    const position = layout[element] ?? defaults;

    return {
      position: "absolute",
      left: `${Math.max(0, Math.min(100, position.x ?? defaults.x))}%`,
      top: `${Math.max(0, Math.min(100, position.y ?? defaults.y))}%`,
      transform: "translate(-50%, -50%)",
      width:
        position.width !== undefined
          ? `${Math.max(5, Math.min(100, position.width))}%`
          : undefined,
      fontSize:
        position.fontSize !== undefined
          ? `${Math.max(10, Math.min(160, position.fontSize))}px`
          : undefined,
      zIndex: 10,
    };
  };

  const cards = content.cards ?? [];

  return (
    <section
      className="relative w-full overflow-hidden border-t border-black/5"
      style={{
        minHeight: `${height}px`,
        height: `${height}px`,
        background: section.background,
        backgroundImage: ((section.backgroundImage ?? backgroundImage) ?? backgroundImage)
          ? `linear-gradient(rgb(255 255 255 / 0.76), rgb(255 255 255 / 0.76)), url("${(section.backgroundImage ?? backgroundImage) ?? backgroundImage}")`
          : undefined,
        backgroundSize: ((section.backgroundImage ?? backgroundImage) ?? backgroundImage) ? "cover" : undefined,
        backgroundPosition: ((section.backgroundImage ?? backgroundImage) ?? backgroundImage) ? "center" : undefined,
      }}
    >
      <div
        className="relative mx-auto h-full w-full max-w-7xl px-5 sm:px-8"
        style={{ minHeight: `${height}px`, height: `${height}px` }}
      >
        {content.eyebrow && (
          <div
            style={styleFor("eyebrow", {
              x: 20,
              y: 15,
              width: 55,
            })}
          >
            <p
              className="text-sm font-bold uppercase tracking-[0.18em]"
              style={{ color: primary }}
            >
              {content.eyebrow}
            </p>
          </div>
        )}

        <div
          style={styleFor("heading", {
            x: 50,
            y: 25,
            width: 60,
            fontSize: 42,
          })}
        >
          <h2
            className="font-bold leading-tight"
            style={{
              fontFamily: previewFontFamily(headingFont),
            }}
          >
            {content.heading}
          </h2>
        </div>

        {content.body && (
          <div
            style={styleFor("body", {
              x: 50,
              y: 39,
              width: 60,
              fontSize: 16,
            })}
          >
            <p className="leading-7 opacity-70">
              {content.body}
            </p>
          </div>
        )}

        {content.actions && content.actions.length > 0 && (
          <div
            style={styleFor("actions", {
              x: 50,
              y: 51,
              width: 55,
            })}
            className="flex flex-wrap gap-3"
          >
            {content.actions.map((action, index) => (
              <PreviewAction
                key={`${action.href}-${action.label}-${index}`}
                action={action}
                primary={primary}
                foreground={foreground}
              />
            ))}
          </div>
        )}

        {section.type === "faq" ? (
          <div
            style={styleFor("cards", {
              x: 50,
              y: 73,
              width: 72,
            })}
            className="grid gap-3"
          >
            {cards.map((card) => (
              <div
                key={card.title}
                className="rounded-2xl bg-white/70 p-5 shadow-sm"
              >
                <div className="flex min-h-[48px] items-center justify-between gap-4 font-semibold">
                  {card.title}
                  <span className="ml-4 text-xl">
                    +
                  </span>
                </div>
                <p className="pt-3 leading-7 opacity-70">
                  {card.text}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div
            style={styleFor("cards", {
              x: 50,
              y: 72,
              width: 84,
            })}
            className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
          >
            {cards.map((card) => (
              <article
                key={card.title}
                className="rounded-3xl bg-white/80 p-7 shadow-sm"
              >
                <h3 className="text-xl font-bold">
                  {card.title}
                </h3>
                {card.price && (
                  <p
                    className="mt-4 text-3xl font-bold"
                    style={{ color: primary }}
                  >
                    {card.price}
                  </p>
                )}
                <p className="mt-4 leading-7 opacity-70">
                  {card.text}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function LiveContentPreview({
  section,
  primary,
  foreground,
  headingFont,
  backgroundImage,
}: {
  section: FitnessSection;
  primary: string;
  foreground: string;
  headingFont?: FitnessPageConfig["brand"]["headingFont"];
  backgroundImage?: string;
}) {
  const content = section.content;
  const layout = section.contentLayout ?? {};
  const height = layout.height ?? 620;

  const clamp = (value: number, min: number, max: number) =>
    Math.max(min, Math.min(max, value));

  const styleFor = (
    element:
      | "eyebrow"
      | "heading"
      | "body"
      | "media"
      | "actions"
      | "bullets"
      | "stat"
      | "cards",
    defaults: {
      x: number;
      y: number;
      width?: number;
      height?: number;
      fontSize?: number;
    }
  ): CSSProperties => {
    const position = layout[element] ?? defaults;
    return {
      left: `${clamp(position.x ?? defaults.x, 0, 100)}%`,
      top: `${clamp(position.y ?? defaults.y, 0, 100)}%`,
      width: position.width
        ? `${clamp(position.width, 5, 100)}%`
        : undefined,
      height: position.height
        ? `${clamp(position.height, 5, 100)}%`
        : undefined,
      fontSize: position.fontSize
        ? `${clamp(position.fontSize, 8, 140)}px`
        : undefined,
      maxWidth: "calc(100% - 24px)",
      boxSizing: "border-box",
    };
  };

  const normalActions = (content.actions ?? []).filter(
    (action) => !action.position
  );
  const positionedActions = (content.actions ?? []).filter(
    (action) => action.position
  );

  return (
    <div
      className="relative overflow-hidden border-t border-black/5"
      style={{
        minHeight: `${height}px`,
        height: `${height}px`,
        background: section.background,
        backgroundImage: ((section.backgroundImage ?? backgroundImage) ?? backgroundImage)
          ? `linear-gradient(rgb(255 255 255 / 0.35), rgb(255 255 255 / 0.35)), url("${(section.backgroundImage ?? backgroundImage) ?? backgroundImage}")`
          : undefined,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div
        className="relative mx-auto h-full w-full max-w-7xl px-5 sm:px-8"
        style={{
          minHeight: `${height}px`,
          height: `${height}px`,
        }}
      >
      {content.eyebrow && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={styleFor("eyebrow", { x: 20, y: 17, width: 55 })}
        >
          <p
            className="text-xs font-bold uppercase tracking-widest"
            style={{ color: primary }}
          >
            {content.eyebrow}
          </p>
        </div>
      )}

      <div
        className="absolute -translate-x-1/2 -translate-y-1/2"
        style={styleFor("heading", {
          x: 25,
          y: 35,
          width: 48,
          fontSize: 52,
        })}
      >
        <h2
          className="font-bold leading-[0.95]"
          style={{
            fontSize: `${layout.heading?.fontSize ?? 52}px`,
            fontFamily: previewFontFamily(headingFont),
          }}
        >
          {content.heading}
        </h2>
      </div>

      {content.body && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={styleFor("body", {
            x: 25,
            y: 55,
            width: 45,
            fontSize: 18,
          })}
        >
          <p
            className="leading-6 opacity-75"
            style={{ fontSize: `${layout.body?.fontSize ?? 18}px` }}
          >
            {content.body}
          </p>
        </div>
      )}

      {content.bullets && content.bullets.length > 0 && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={styleFor("bullets", { x: 25, y: 73, width: 45 })}
        >
          <ul className="grid gap-2 sm:grid-cols-2">
            {content.bullets.map((bullet, index) => (
              <li
                key={`${bullet}-${index}`}
                className="flex items-center gap-2 text-sm"
              >
                <span
                  className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] text-white"
                  style={{ backgroundColor: primary }}
                >
                  ✓
                </span>
                <span>{bullet}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {content.stat && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 border-l-2 pl-4"
          style={styleFor("stat", { x: 25, y: 84, width: 40 })}
        >
          <p className="text-3xl font-bold">{content.stat.value}</p>
          <p className="mt-1 text-sm opacity-65">{content.stat.label}</p>
        </div>
      )}

      {(normalActions.length > 0 || positionedActions.length > 0) && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-wrap gap-2"
          style={styleFor("actions", { x: 25, y: 88, width: 45 })}
        >
          {normalActions.map((action, index) => (
            <PreviewAction
              key={`content-normal-${action.label}-${index}`}
              action={action}
              primary={primary}
              foreground={foreground}
            />
          ))}
        </div>
      )}

      {positionedActions.map((action, index) => (
        <div
          key={`content-positioned-${action.label}-${index}`}
          className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2"
          style={{
            left: `${clamp(action.position?.x ?? 50, 0, 100)}%`,
            top: `${clamp(action.position?.y ?? 50, 0, 100)}%`,
          }}
        >
          <PreviewAction
            action={action}
            primary={primary}
            foreground={foreground}
          />
        </div>
      ))}

      {hasMediaSource(section.media?.src) && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-3xl"
          style={styleFor("media", {
            x: 76,
            y: 50,
            width: 40,
            height: 70,
          })}
        >
          <PreviewMedia media={section.media} />
        </div>
      )}

      {content.cards && content.cards.length > 0 && (
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 grid gap-4 sm:grid-cols-2"
          style={styleFor("cards", { x: 75, y: 82, width: 42 })}
        >
          {content.cards.slice(0, 4).map((card, index) => (
            <div
              key={`${card.title}-${index}`}
              className="rounded-xl bg-white/85 p-3 text-xs shadow-sm"
            >
              {hasMediaSource(card.media?.src) && (
                <div className="mb-2 overflow-hidden rounded-lg">
                  <PreviewMedia media={card.media} />
                </div>
              )}
              <b>{card.title}</b>
              {card.price && (
                <p className="mt-1 font-bold" style={{ color: primary }}>
                  {card.price}
                </p>
              )}
              <p className="mt-1 opacity-60">{card.text}</p>
            </div>
          ))}
        </div>
      )}
      </div>
    </div>
  );
}

function LiveHeroPreview({
  section,
  primary,
  foreground,
  headingFont,
  backgroundImage,
}: {
  section: FitnessSection;
  primary: string;
  foreground: string;
  headingFont?: FitnessPageConfig["brand"]["headingFont"];
  backgroundImage?: string;
}) {
  const hero = section.heroLayout ?? {};

  const configuredHeight = Math.max(
    420,
    Math.min(1400, hero.height ?? 680)
  );

  const mediaHeight = Math.max(
    5,
    Math.min(100, hero.media?.height ?? 70)
  );

  const mediaY = Math.max(
    0,
    Math.min(100, hero.media?.y ?? 50)
  );

  const mediaBottomPercent =
    mediaY + mediaHeight / 2;

  const canvasHeight = Math.min(
    2400,
    Math.ceil(
      Math.max(
        configuredHeight,
        configuredHeight *
          Math.max(
            1,
            mediaBottomPercent / 100
          )
      )
    )
  );

  const positionStyle = (
    position: HeroElementPosition | undefined,
    defaults: {
      x: number;
      y: number;
      width?: number;
      height?: number;
      fontSize?: number;
      zIndex?: number;
    }
  ): CSSProperties => {
    const x = Math.max(
      0,
      Math.min(
        100,
        position?.x ?? defaults.x
      )
    );

    const y = Math.max(
      0,
      Math.min(
        100,
        position?.y ?? defaults.y
      )
    );

    return {
      position: "absolute",
      left: `${x}%`,
      top: `${y}%`,
      width:
        position?.width !== undefined
          ? `${Math.max(
              5,
              Math.min(
                100,
                position.width
              )
            )}%`
          : defaults.width !== undefined
            ? `${defaults.width}%`
            : undefined,
      height:
        position?.height !== undefined
          ? `${Math.max(
              5,
              Math.min(
                100,
                position.height
              )
            )}%`
          : defaults.height !== undefined
            ? `${defaults.height}%`
            : undefined,
      fontSize:
        position?.fontSize !== undefined
          ? `${Math.max(
              8,
              Math.min(
                140,
                position.fontSize
              )
            )}px`
          : defaults.fontSize !== undefined
            ? `${defaults.fontSize}px`
            : undefined,
      transform:
        "translate(-50%, -50%)",
      zIndex:
        position?.zIndex ??
        defaults.zIndex ??
        1,
      maxWidth: "calc(100% - 24px)",
      boxSizing: "border-box",
    };
  };

  const normalActions = (
    section.content.actions ?? []
  ).filter((action) => !action.position);

  const positionedActions = (
    section.content.actions ?? []
  ).filter((action) => action.position);

  return (
    <section
      className="relative w-full overflow-hidden border-t border-black/5"
      style={{
        minHeight: `${canvasHeight}px`,
        background: section.background,
        backgroundImage:
          (section.backgroundImage ?? backgroundImage)
            ? `linear-gradient(rgb(255 255 255 / 0.32), rgb(255 255 255 / 0.32)), url("${(section.backgroundImage ?? backgroundImage) ?? backgroundImage}")`
            : undefined,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div
        className="relative mx-auto w-full max-w-7xl"
        style={{
          height: `${canvasHeight}px`,
        }}
      >
        {section.content.eyebrow && (
          <div
            style={positionStyle(
              hero.eyebrow,
              {
                x: 22,
                y: 18,
                width: 56,
                zIndex: 20,
              }
            )}
          >
            <p
              className="text-xs font-bold uppercase tracking-widest"
              style={{ color: primary }}
            >
              {section.content.eyebrow}
            </p>
          </div>
        )}

        <div
          style={positionStyle(
            hero.heading,
            {
              x: 28,
              y: 40,
              width: 52,
              fontSize: 64,
              zIndex: 20,
            }
          )}
        >
          <h2
            className="font-bold leading-[0.95]"
            style={{
              fontSize:
                `${hero.heading?.fontSize ?? 64}px`,
              fontFamily:
                previewFontFamily(
                  headingFont
                ),
            }}
          >
            {section.content.heading}
          </h2>
        </div>

        {section.content.body && (
          <div
            style={positionStyle(
              hero.body,
              {
                x: 27,
                y: 62,
                width: 46,
                fontSize: 18,
                zIndex: 20,
              }
            )}
          >
            <p
              className="leading-8 opacity-75"
              style={{
                fontSize:
                  `${hero.body?.fontSize ?? 18}px`,
              }}
            >
              {section.content.body}
            </p>
          </div>
        )}

        {hasMediaSource(
          section.media?.src
        ) && (
          <div
            style={positionStyle(
              hero.media,
              {
                x: 76,
                y: 50,
                width: 40,
                height: 70,
                zIndex: 1,
              }
            )}
          >
            <PreviewMedia
              media={section.media}
              fit="contain"
            />
          </div>
        )}

        {normalActions.length > 0 && (
          <div
            style={positionStyle(
              hero.actions,
              {
                x: 25,
                y: 78,
                width: 46,
                zIndex: 30,
              }
            )}
          >
            <div className="flex flex-wrap gap-2">
              {normalActions.map(
                (action, index) => (
                  <PreviewAction
                    key={`hero-normal-${action.href}-${index}`}
                    action={action}
                    primary={primary}
                    foreground={foreground}
                  />
                )
              )}
            </div>
          </div>
        )}

        {positionedActions.map(
          (action, index) => (
            <div
              key={`hero-positioned-${action.href}-${index}`}
              className="pointer-events-none absolute"
              style={{
                left: `${Math.max(
                  0,
                  Math.min(
                    100,
                    action.position?.x ?? 50
                  )
                )}%`,
                top: `${Math.max(
                  0,
                  Math.min(
                    100,
                    action.position?.y ?? 50
                  )
                )}%`,
                transform:
                  "translate(-50%, -50%)",
                zIndex: 30,
              }}
            >
              <PreviewAction
                action={action}
                primary={primary}
                foreground={foreground}
              />
            </div>
          )
        )}
      </div>
    </section>
  );
}

/*
 * ============================================================
 * SHARED EDITOR COMPONENTS
 * ============================================================
 */

function MediaField({
  label,
  value,
  accept,
  onUploaded,
  onRemove,
}: {
  label: string;
  value?: string;
  accept?: string;
  onUploaded: (url: string, kind?: "image" | "video") => void;
  onRemove: () => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <SupabaseMediaUpload
            label={label}
            accept={accept}
            value={value ?? ""}
            onUploaded={onUploaded}
          />
        </div>
        {value && (
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Delete ${label}`}
            title={`Delete ${label}`}
            className="mb-0 min-h-[48px] shrink-0 rounded-xl border border-red-300 bg-red-50 px-4 text-xs font-bold text-red-700 transition-colors hover:bg-red-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
          >
            Delete
          </button>
        )}
      </div>
    </div>
  );
}

function Panel({
  title,
  children,
  tone = "default",
  className = "",
}: {
  title: string;
  children: React.ReactNode;
  tone?: "default" | "branding" | "navigation";
  className?: string;
}) {
  const toneClass =
    tone === "branding"
      ? "border-2 border-indigo-300 bg-indigo-50 shadow-sm"
      : tone === "navigation"
        ? "border-2 border-amber-300 bg-amber-50 shadow-sm"
        : "border border-black/5 bg-white shadow-sm";

  return (
    <section
      className={`rounded-3xl p-5 ${toneClass} ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold">
          {title}
        </h2>

        {tone === "branding" && (
          <span className="rounded-full bg-indigo-600 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-white">
            Global
          </span>
        )}

        {tone === "navigation" && (
          <span className="rounded-full bg-amber-500 px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-black">
            Global
          </span>
        )}
      </div>

      {children}
    </section>
  );
}

function TextField({
  label,
  value,
  onChange,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  multiline?: boolean;
}) {
  const [draft, setDraft] = useState(value);
  const focusedRef = useRef(false);

  // Sync external changes only when the field is not being edited.
  // This keeps the input's own DOM/value stable while the parent config
  // updates for the live preview.
  useEffect(() => {
    if (!focusedRef.current && draft !== value) {
      setDraft(value);
    }
  }, [value, draft]);

  const handleChange = (nextValue: string) => {
    setDraft(nextValue);
    onChange(nextValue);
  };

  const commonProps = {
    value: draft,
    onFocus: () => {
      focusedRef.current = true;
    },
    onBlur: () => {
      focusedRef.current = false;
      if (draft !== value) {
        onChange(draft);
      }
    },
  };

  const classes =
    "mt-2 w-full rounded-xl border border-black/10 bg-white px-3 py-3 text-sm outline-none ring-[#D95B3E] focus:ring-2";

  return (
    <label className="mt-4 block text-sm font-semibold">
      {label}

      {multiline ? (
        <textarea
          {...commonProps}
          onChange={(event) => handleChange(event.target.value)}
          className={`${classes} min-h-24`}
        />
      ) : (
        <input
          {...commonProps}
          onChange={(event) => handleChange(event.target.value)}
          className={`${classes} min-h-[48px]`}
        />
      )}
    </label>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="mt-4 flex items-center justify-between gap-3 text-sm font-semibold">
      {label}

      <span className="flex items-center gap-2 rounded-xl border border-black/10 p-1">
        <input
          aria-label={label}
          type="color"
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
          className="h-8 w-8 cursor-pointer rounded-lg border-0 bg-transparent"
        />

        <input
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
          className="w-20 bg-transparent text-xs outline-none"
        />
      </span>
    </label>
  );
}