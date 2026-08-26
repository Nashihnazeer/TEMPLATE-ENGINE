"use client";

import Image from "next/image";
import Link from "next/link";
import { type CSSProperties, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

type FontFamily = "sans" | "serif" | "mono";
type AspectRatio = "square" | "portrait" | "video";
type SectionLayout =
  | "textLeftImageRight"
  | "textRightImageLeft"
  | "centeredVertical";
type MotionSpeed = "subtle" | "normal" | "energetic";
export type SectionType = "hero" | "content" | "pricing" | "testimonials" | "faq" | "beforeAfter";

export interface BrandTokens {
  background: string;
  backgroundImage?: string;
  foreground: string;
  primary: string;
  muted?: string;
  surface?: string;
  headingFont?: FontFamily;
  bodyFont?: FontFamily;
}

export interface SpacingConfig {
  paddingTop?: "none" | "sm" | "md" | "lg" | "xl";
  paddingBottom?: "none" | "sm" | "md" | "lg" | "xl";
}

export interface AnimationConfig {
  speed?: MotionSpeed;
  fade?: boolean;
  shift?: "none" | "up" | "down" | "left" | "right";
  scale?: number;
  hover?: "none" | "lift" | "scale";
}

export interface MediaAsset {
  src: string;
  alt: string;
  kind?: "image" | "video";
  aspect?: AspectRatio;
  priority?: boolean;
  focalPoint?: string;
}

export interface ActionNode {
  label: string;
  href: string;
  variant?: "solid" | "outline" | "ghost";
  external?: boolean;
}

export interface ContentNode {
  eyebrow?: string;
  heading: string;
  body?: string;
  actions?: ActionNode[];
  bullets?: string[];
  stat?: { value: string; label: string };
  cards?: Array<{ title: string; text: string; price?: string }>;
  beforeAfterStyle?: "slider" | "infiniteScroll" | "grid";
}

export interface FitnessSection extends SpacingConfig {
  id: string;
  isHidden?: boolean;
  layout: SectionLayout;
  content: ContentNode;
  media?: MediaAsset;
  animation?: AnimationConfig;
  background?: string;
  backgroundImage?: string;
  type?: SectionType;
}

export interface FitnessPageConfig {
  brand: BrandTokens;
  sections: FitnessSection[];
}

const fontClass: Record<FontFamily, string> = {
  sans: "font-sans",
  serif: "font-serif",
  mono: "font-mono",
};

const spacingClass: Record<NonNullable<SpacingConfig["paddingTop"]>, string> = {
  none: "pt-0",
  sm: "pt-8 md:pt-10",
  md: "pt-12 md:pt-16",
  lg: "pt-16 md:pt-24",
  xl: "pt-20 md:pt-32",
};

const bottomSpacingClass: Record<NonNullable<SpacingConfig["paddingBottom"]>, string> = {
  none: "pb-0",
  sm: "pb-8 md:pb-10",
  md: "pb-12 md:pb-16",
  lg: "pb-16 md:pb-24",
  xl: "pb-20 md:pb-32",
};

function sectionMotion(config: AnimationConfig = {}) {
  const distance = config.speed === "energetic" ? 40 : config.speed === "subtle" ? 14 : 24;
  const duration = config.speed === "energetic" ? 0.7 : config.speed === "subtle" ? 0.4 : 0.55;
  const shift = config.shift ?? "up";
  const offset = {
    up: { x: 0, y: distance },
    down: { x: 0, y: -distance },
    left: { x: distance, y: 0 },
    right: { x: -distance, y: 0 },
    none: { x: 0, y: 0 },
  }[shift];

  return {
    initial: { opacity: config.fade === false ? 1 : 0, ...offset, scale: config.scale ?? 0.98 },
    whileInView: { opacity: 1, x: 0, y: 0, scale: 1 },
    viewport: { once: true, amount: 0.2 },
    transition: { duration, ease: [0.22, 1, 0.36, 1] as const },
  };
}

function Action({ action, brand }: { action: ActionNode; brand: BrandTokens }) {
  const classes = {
    solid: "text-white shadow-lg hover:-translate-y-0.5",
    outline: "border hover:-translate-y-0.5",
    ghost: "hover:bg-black/5",
  }[action.variant ?? "solid"];
  const style: CSSProperties =
    action.variant === "solid"
      ? { backgroundColor: brand.primary }
      : action.variant === "outline"
        ? { borderColor: brand.primary, color: brand.primary }
        : { color: brand.foreground };

  return (
    <Link
      href={action.href}
      target={action.external ? "_blank" : undefined}
      rel={action.external ? "noreferrer" : undefined}
      className={`inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full px-6 text-sm font-semibold transition-transform duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 ${classes}`}
      style={style}
    >
      {action.label}
    </Link>
  );
}

function SectionMedia({ media, animation }: { media: MediaAsset; animation?: AnimationConfig }) {
  const reduceMotion = useReducedMotion();
  const aspect = { square: "aspect-square", portrait: "aspect-[3/4]", video: "aspect-video" }[
    media.aspect ?? "portrait"
  ];
  const hover = animation?.hover === "scale" ? { scale: 1.025 } : animation?.hover === "lift" ? { y: -8 } : {};

  return (
    <motion.div
      className={`relative overflow-hidden rounded-3xl ${aspect} bg-black/10 shadow-2xl shadow-black/10`}
      whileHover={reduceMotion ? undefined : hover}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      {media.kind === "video" || /\.(mp4|webm|ogg|mov)(?:\?.*)?$/i.test(media.src) ? (
        <video className="h-full w-full object-cover" controls playsInline preload="metadata" aria-label={media.alt}>
          <source src={media.src} />
          Your browser does not support this video.
        </video>
      ) : <Image src={media.src} alt={media.alt} fill priority={media.priority} sizes="(max-width: 767px) 100vw, 50vw" className="object-cover" style={{ objectPosition: media.focalPoint ?? "center" }} />}
    </motion.div>
  );
}

function SectionContent({ content, brand }: { content: ContentNode; brand: BrandTokens }) {
  return (
    <div className="flex min-w-0 flex-col items-start">
      {content.eyebrow && (
        <p className="mb-4 text-sm font-bold uppercase tracking-[0.18em]" style={{ color: brand.primary }}>
          {content.eyebrow}
        </p>
      )}
      <h2 className={`text-balance text-4xl font-bold tracking-tight sm:text-5xl ${fontClass[brand.headingFont ?? "sans"]}`}>
        {content.heading}
      </h2>
      {content.body && (
        <p className={`mt-6 max-w-xl text-pretty text-base leading-8 opacity-75 sm:text-lg ${fontClass[brand.bodyFont ?? "sans"]}`}>
          {content.body}
        </p>
      )}
      {content.bullets && (
        <ul className="mt-7 grid w-full gap-3 sm:grid-cols-2">
          {content.bullets.map((bullet) => (
            <li key={bullet} className="flex min-h-[48px] items-center gap-3 text-sm font-medium">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs text-white" style={{ backgroundColor: brand.primary }}>✓</span>
              {bullet}
            </li>
          ))}
        </ul>
      )}
      {content.stat && (
        <div className="mt-8 border-l-2 pl-5" style={{ borderColor: brand.primary }}>
          <p className="text-3xl font-bold">{content.stat.value}</p>
          <p className="mt-1 text-sm opacity-65">{content.stat.label}</p>
        </div>
      )}
      {content.actions && (
        <div className="mt-8 flex flex-wrap gap-3">
          {content.actions.map((action) => <Action key={`${action.href}-${action.label}`} action={action} brand={brand} />)}
        </div>
      )}
    </div>
  );
}

function FitnessSectionBlock({ section, brand }: { section: FitnessSection; brand: BrandTokens }) {
  if (section.isHidden) return null;

  const centered = section.layout === "centeredVertical";
  const textFirst = section.layout !== "textRightImageLeft";
  const content = <SectionContent content={section.content} brand={brand} />;
  const media = section.media && <SectionMedia media={section.media} animation={section.animation} />;

  return (
    <section
      id={section.id}
      data-layout-block={section.id}
      className={`relative overflow-x-hidden ${spacingClass[section.paddingTop ?? "lg"]} ${bottomSpacingClass[section.paddingBottom ?? "lg"]}`}
      style={{
        backgroundColor: section.background,
        backgroundImage: section.backgroundImage
          ? `linear-gradient(rgb(255 255 255 / 0.76), rgb(255 255 255 / 0.76)), url("${section.backgroundImage.replaceAll('"', "\\\"")}")`
          : undefined,
        backgroundSize: section.backgroundImage ? "cover" : undefined,
        backgroundPosition: section.backgroundImage ? "center" : undefined,
      }}
    >
      <motion.div
        {...sectionMotion(section.animation)}
        className={`mx-auto grid w-full max-w-7xl gap-10 px-5 sm:px-8 ${centered ? "max-w-3xl text-center" : "items-center md:grid-cols-2 md:gap-16 lg:gap-24"}`}
      >
        {section.type === "pricing" || section.type === "testimonials" || section.type === "faq" || section.type === "beforeAfter" ? (
          <SpecialSection section={section} brand={brand} />
        ) : centered ? (
          <div className="mx-auto flex max-w-2xl flex-col items-center [&>div]:items-center">{content}{media && <div className="mt-10 w-full">{media}</div>}</div>
        ) : (
          <>
            <div className={textFirst ? "md:order-1" : "md:order-2"}>{content}</div>
            {media && <div className={textFirst ? "md:order-2" : "md:order-1"}>{media}</div>}
          </>
        )}
      </motion.div>
    </section>
  );
}

function SpecialSection({ section, brand }: { section: FitnessSection; brand: BrandTokens }) {
  const cards = section.content.cards ?? [];
  const heading = <div className="mx-auto mb-10 max-w-2xl text-center"><SectionContent content={{ eyebrow: section.content.eyebrow, heading: section.content.heading, body: section.content.body }} brand={brand} /></div>;

  if (section.type === "faq") return <div className="mx-auto w-full max-w-3xl">{heading}<div className="space-y-3">{cards.map((card) => <details key={card.title} className="group rounded-2xl bg-white/70 p-5 shadow-sm"><summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between font-semibold">{card.title}<span className="ml-4 text-xl group-open:rotate-45">+</span></summary><p className="pt-3 leading-7 opacity-70">{card.text}</p></details>)}</div></div>;

  if (section.type === "beforeAfter") {
    const layout = section.content.beforeAfterStyle === "grid" ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-1 md:grid-cols-2";
    return <div className="w-full">{heading}<div className={`grid gap-5 ${layout}`}>{cards.map((card, index) => <div key={card.title} className="overflow-hidden rounded-3xl bg-white shadow-sm"><div className="aspect-[4/3] bg-gradient-to-br from-stone-300 via-stone-100 to-emerald-200" /><div className="p-5"><p className="text-xs font-bold uppercase tracking-widest" style={{ color: brand.primary }}>Transformation {index + 1}</p><h3 className="mt-2 font-bold">{card.title}</h3><p className="mt-2 text-sm leading-6 opacity-70">{card.text}</p></div></div>)}</div></div>;
  }

  return <div className="w-full">{heading}<div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">{cards.map((card) => <article key={card.title} className="rounded-3xl bg-white/80 p-7 shadow-sm"><h3 className="text-xl font-bold">{card.title}</h3>{card.price && <p className="mt-4 text-3xl font-bold" style={{ color: brand.primary }}>{card.price}</p>}<p className="mt-4 leading-7 opacity-70">{card.text}</p></article>)}</div></div>;
}

/** Render a complete fitness marketing page from a serializable CMS/API configuration. */
export function FitnessPageLayout({ config }: { config: FitnessPageConfig }): ReactNode {
  return (
    <main
      className={`min-h-screen overflow-x-hidden ${fontClass[config.brand.bodyFont ?? "sans"]}`}
      style={{
        backgroundColor: config.brand.background,
        backgroundImage: config.brand.backgroundImage ? `url("${config.brand.backgroundImage.replaceAll('"', "\\\"")}")` : undefined,
        backgroundSize: config.brand.backgroundImage ? "cover" : undefined,
        backgroundPosition: config.brand.backgroundImage ? "center" : undefined,
        backgroundAttachment: config.brand.backgroundImage ? "fixed" : undefined,
        color: config.brand.foreground,
      }}
    >
      {config.sections.map((section) => <FitnessSectionBlock key={section.id} section={section} brand={config.brand} />)}
    </main>
  );
}
