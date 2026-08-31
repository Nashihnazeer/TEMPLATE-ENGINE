"use client";

import Image from "next/image";
import Link from "next/link";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

type FontFamily = "sans" | "serif" | "mono";
type AspectRatio = "square" | "portrait" | "video";

type SectionLayout =
  | "textLeftImageRight"
  | "textRightImageLeft"
  | "centeredVertical";

type MotionSpeed = "subtle" | "normal" | "energetic";

export type SectionType =
  | "hero"
  | "content"
  | "pricing"
  | "testimonials"
  | "faq"
  | "beforeAfter";

export interface BrandTokens {
  background: string;
  backgroundImage?: string;
  navigationBackgroundImage?: string;
  foreground: string;
  primary: string;
  muted?: string;
  surface?: string;
  headingFont?: FontFamily;
  bodyFont?: FontFamily;
  logoText?: string;
  logoImage?: string;
  navigation?: Array<{
    id?: string;
    label: string;
    href: string;
  }>;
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


/**
 * Absolute positioning/sizing controls for elements inside a Hero.
 * x/y are percentages relative to the Hero canvas.
 * width is a percentage of the Hero canvas.
 * fontSize is in pixels and is used by text elements.
 */
export interface HeroElementPosition {
  x: number;
  y: number;
  width?: number;
  height?: number;
  fontSize?: number;
  zIndex?: number;
}

export interface ContentLayoutConfig {
  /**
   * Content section canvas height in pixels.
   */
  height?: number;

  eyebrow?: HeroElementPosition;
  heading?: HeroElementPosition;
  body?: HeroElementPosition;
  media?: HeroElementPosition;
  actions?: HeroElementPosition;
  bullets?: HeroElementPosition;
  stat?: HeroElementPosition;
  cards?: HeroElementPosition;
}

export interface HeroLayoutConfig {
  /**
   * Hero canvas height in pixels.
   * If omitted, the Hero uses its responsive minimum height.
   */
  height?: number;

  eyebrow?: HeroElementPosition;
  heading?: HeroElementPosition;
  body?: HeroElementPosition;
  media?: HeroElementPosition;

  /**
   * Controls the normal button group when buttons have no
   * individual position.
   */
  actions?: HeroElementPosition;
}

export interface MediaAsset {
  src: string;
  alt: string;
  kind?: "image" | "video";
  aspect?: AspectRatio;
  priority?: boolean;
  focalPoint?: string;
  transparent?: boolean;
}

export interface ActionNode {
  label: string;
  href: string;

  // Button style
  variant?: "solid" | "outline" | "ghost";

  // Open in new tab
  external?: boolean;

  // Button shape
  shape?: "pill" | "rounded" | "soft" | "square" | "circle";

  // Button size
  size?: "sm" | "md" | "lg";

  // Custom colors
  backgroundColor?: string;
  textColor?: string;
  borderColor?: string;

  // Optional free positioning inside the Hero
  position?: {
    x: number;
    y: number;
  };
}

export interface BeforeAfterCard {
  id?: string;
  title: string;
  text: string;
  before?: MediaAsset;
  after?: MediaAsset;
}

export interface BeforeAfterLayoutConfig {
  height?: number;
  eyebrow?: HeroElementPosition;
  heading?: HeroElementPosition;
  body?: HeroElementPosition;
  cards?: HeroElementPosition;
  controls?: HeroElementPosition;
}

export interface ContentNode {
  eyebrow?: string;
  heading: string;
  body?: string;
  actions?: ActionNode[];
  bullets?: string[];
  stat?: {
    value: string;
    label: string;
  };
  cards?: Array<{
    title: string;
    text: string;
    price?: string;
    media?: MediaAsset;
  }>;
  beforeAfterStyle?: "slider" | "infiniteScroll" | "grid";
  beforeAfterCards?: BeforeAfterCard[];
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

  /**
   * Hero-only visual editor configuration.
   * When present, Hero elements are positioned independently
   * inside the Hero canvas.
   */
  heroLayout?: HeroLayoutConfig;

  /**
   * Content-only visual editor configuration.
   * Elements are positioned independently inside the Content canvas.
   */
  contentLayout?: ContentLayoutConfig;

  /**
   * Before / After visual editor configuration.
   */
  beforeAfterLayout?: BeforeAfterLayoutConfig;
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

const spacingClass: Record<
  NonNullable<SpacingConfig["paddingTop"]>,
  string
> = {
  none: "pt-0",
  sm: "pt-8 md:pt-10",
  md: "pt-12 md:pt-16",
  lg: "pt-16 md:pt-24",
  xl: "pt-20 md:pt-32",
};

const bottomSpacingClass: Record<
  NonNullable<SpacingConfig["paddingBottom"]>,
  string
> = {
  none: "pb-0",
  sm: "pb-8 md:pb-10",
  md: "pb-12 md:pb-16",
  lg: "pb-16 md:pb-24",
  xl: "pb-20 md:pb-32",
};

function sectionMotion(config: AnimationConfig = {}) {
  const distance =
    config.speed === "energetic"
      ? 40
      : config.speed === "subtle"
        ? 14
        : 24;

  const duration =
    config.speed === "energetic"
      ? 0.7
      : config.speed === "subtle"
        ? 0.4
        : 0.55;

  const shift = config.shift ?? "up";

  const offset = {
    up: { x: 0, y: distance },
    down: { x: 0, y: -distance },
    left: { x: distance, y: 0 },
    right: { x: -distance, y: 0 },
    none: { x: 0, y: 0 },
  }[shift];

  return {
    initial: {
      opacity: config.fade === false ? 1 : 0,
      ...offset,
      scale: config.scale ?? 0.98,
    },
    whileInView: {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
    },
    viewport: {
      once: true,
      amount: 0.2,
    },
    transition: {
      duration,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  };
}

/**
 * Reusable button renderer.
 *
 * Supports:
 * - Solid / outline / ghost
 * - Pill / rounded / soft / square / circle
 * - Small / medium / large
 * - Custom background / text / border colors
 */
function Action({
  action,
  brand,
}: {
  action: ActionNode;
  brand: BrandTokens;
}) {
  const variant = action.variant ?? "solid";
  const shape = action.shape ?? "pill";
  const size = action.size ?? "md";

  const shapeClass = {
    pill: "rounded-full",
    rounded: "rounded-2xl",
    soft: "rounded-lg",
    square: "rounded-none",
    circle: "aspect-square rounded-full px-0",
  }[shape];

  const sizeClass = {
    sm: "min-h-[40px] px-4 text-xs",
    md: "min-h-[48px] px-6 text-sm",
    lg: "min-h-[56px] px-8 text-base",
  }[size];

  const variantClass = {
    solid: "text-white shadow-lg hover:-translate-y-0.5",
    outline: "border-2 hover:-translate-y-0.5",
    ghost: "hover:bg-black/5",
  }[variant];

  const style: CSSProperties = {
    backgroundColor:
      action.backgroundColor ??
      (variant === "solid" ? brand.primary : "transparent"),

    color:
      action.textColor ??
      (variant === "solid"
        ? "#ffffff"
        : variant === "outline"
          ? brand.primary
          : brand.foreground),

    borderColor:
      action.borderColor ??
      (variant === "outline" ? brand.primary : "transparent"),
  };

  return (
    <Link
      href={action.href || "#"}
      target={action.external ? "_blank" : undefined}
      rel={action.external ? "noreferrer" : undefined}
      className={[
        "inline-flex",
        "min-w-[48px]",
        "items-center",
        "justify-center",
        "font-semibold",
        "transition-all",
        "duration-200",
        "focus-visible:outline",
        "focus-visible:outline-2",
        "focus-visible:outline-offset-4",
        shapeClass,
        sizeClass,
        variantClass,
      ].join(" ")}
      style={style}
    >
      {action.label}
    </Link>
  );
}

function HeroMedia({
  media,
}: {
  media: MediaAsset;
}) {
  const isVideo =
    media.kind === "video" ||
    /\\.(mp4|webm|ogg|mov)(?:\\?.*)?$/i.test(media.src);

  if (isVideo) {
    return (
      <video
        src={media.src}
        controls
        playsInline
        preload="metadata"
        className="block h-full w-full object-contain"
        style={{
          objectPosition: media.focalPoint ?? "center",
        }}
        aria-label={media.alt}
      />
    );
  }

  return (
    <Image
      src={media.src}
      alt={media.alt}
      fill
      priority={media.priority}
      sizes="(max-width: 767px) 100vw, 40vw"
      className="object-contain"
      style={{
        objectPosition: media.focalPoint ?? "center",
      }}
    />
  );
}

function SectionMedia({
  media,
  animation,
}: {
  media: MediaAsset;
  animation?: AnimationConfig;
}) {
  const reduceMotion = useReducedMotion();

  const aspect = {
    square: "aspect-square",
    portrait: "aspect-[3/4]",
    video: "aspect-video",
  }[media.aspect ?? "portrait"];

  const hover =
    animation?.hover === "scale"
      ? { scale: 1.025 }
      : animation?.hover === "lift"
        ? { y: -8 }
        : {};

  const transparent =
    media.transparent || /\.png(?:\?.*)?$/i.test(media.src);

  return (
    <motion.div
      className={[
        "relative",
        "overflow-hidden",
        transparent
          ? "bg-transparent shadow-none"
          : "rounded-3xl bg-black/10 shadow-2xl shadow-black/10",
        aspect,
      ].join(" ")}
      whileHover={reduceMotion ? undefined : hover}
      transition={{
        duration: 0.35,
        ease: "easeOut",
      }}
    >
      {media.kind === "video" ||
      /\.(mp4|webm|ogg|mov)(?:\?.*)?$/i.test(media.src) ? (
        <video
          className="h-full w-full object-cover"
          controls
          playsInline
          preload="metadata"
          aria-label={media.alt}
        >
          <source src={media.src} />
          Your browser does not support this video.
        </video>
      ) : (
        <Image
          src={media.src}
          alt={media.alt}
          fill
          priority={media.priority}
          sizes="(max-width: 767px) 100vw, 50vw"
          className="object-contain"
          style={{
            objectPosition:
              media.focalPoint ?? "center",
          }}
        />
      )}
    </motion.div>
  );
}

function hasMediaSource(value: string | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function sectionBackgroundImage(
  section: FitnessSection
): string | undefined {
  return hasMediaSource(section.backgroundImage)
    ? section.backgroundImage
    : undefined;
}

function PageNavigation({
  brand,
}: {
  brand: BrandTokens;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const navigation = (brand.navigation ?? []).slice(0, 7);

  return (
    <header
      className="fixed left-1/2 top-4 z-[100] flex min-h-[72px] w-[calc(100%-2rem)] -translate-x-1/2 items-center justify-between rounded-2xl border border-white/20 px-5 shadow-xl backdrop-blur-md transition-shadow sm:px-8"
      style={{
        backgroundColor: hasMediaSource(
          brand.navigationBackgroundImage
        )
          ? "rgb(255 255 255 / 0.22)"
          : "rgb(255 255 255 / 0.16)",
        backgroundImage: hasMediaSource(brand.navigationBackgroundImage)
          ? `url("${brand.navigationBackgroundImage.replaceAll('"', '\\"')}")`
          : undefined,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      <Link
        href="#top"
        className="inline-flex min-h-[48px] min-w-[48px] items-center gap-3 font-bold"
        aria-label="Homepage"
      >
        {hasMediaSource(brand.logoImage) && (
          <span className="relative h-10 w-10">
            <Image
              src={brand.logoImage}
              alt="Logo"
              fill
              sizes="40px"
              className="object-contain"
            />
          </span>
        )}

        <span>{brand.logoText ?? "FitCoach"}</span>
      </Link>

      <nav
        className="hidden items-center gap-1 lg:flex"
        aria-label="Primary navigation"
      >
        {navigation.map((item, index) => (
          <Link
            key={item.id ?? `navigation-item-${index}`}
            href={item.href}
            className="inline-flex min-h-[48px] items-center rounded-full px-4 text-sm font-semibold transition-colors hover:bg-black/10 hover:text-current focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <button
        onClick={() => setMenuOpen((open) => !open)}
        className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full border border-black/15 px-4 text-sm font-bold transition-colors hover:bg-black/10"
        aria-expanded={menuOpen}
        aria-label="Toggle navigation menu"
      >
        <span className="mr-2 lg:hidden">
          {menuOpen ? "Close" : "Menu"}
        </span>

        <span aria-hidden="true">☰</span>
      </button>

      {menuOpen && (
        <nav
          className="absolute right-5 top-[64px] flex w-64 flex-col rounded-2xl bg-white p-2 shadow-2xl lg:right-8"
          aria-label="Menu"
        >
          {navigation.map((item, index) => (
            <Link
              key={`navigation-item-${index}`}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className="flex min-h-[48px] items-center rounded-xl px-4 text-sm font-semibold hover:bg-stone-100"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

function SectionContent({
  content,
  brand,
}: {
  content: ContentNode;
  brand: BrandTokens;
}) {
  return (
    <div className="flex min-w-0 flex-col items-start">
      {content.eyebrow && (
        <p
          className="mb-4 text-sm font-bold uppercase tracking-[0.18em]"
          style={{
            color: brand.primary,
          }}
        >
          {content.eyebrow}
        </p>
      )}

      <h2
        className={`text-balance text-4xl font-bold tracking-tight sm:text-5xl ${fontClass[brand.headingFont ?? "sans"]}`}
      >
        {content.heading}
      </h2>

      {content.body && (
        <p
          className={`mt-6 max-w-xl text-pretty text-base leading-8 opacity-75 sm:text-lg ${fontClass[brand.bodyFont ?? "sans"]}`}
        >
          {content.body}
        </p>
      )}

      {content.bullets && (
        <ul className="mt-7 grid w-full gap-3 sm:grid-cols-2">
          {content.bullets.map((bullet) => (
            <li
              key={bullet}
              className="flex min-h-[48px] items-center gap-3 text-sm font-medium"
            >
              <span
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs text-white"
                style={{
                  backgroundColor: brand.primary,
                }}
              >
                ✓
              </span>

              {bullet}
            </li>
          ))}
        </ul>
      )}

      {content.stat && (
        <div
          className="mt-8 border-l-2 pl-5"
          style={{
            borderColor: brand.primary,
          }}
        >
          <p className="text-3xl font-bold">
            {content.stat.value}
          </p>

          <p className="mt-1 text-sm opacity-65">
            {content.stat.label}
          </p>
        </div>
      )}

      {content.actions && (
        <div className="mt-8 flex flex-wrap gap-3">
          {content.actions
            .filter((action) => !action.position)
            .map((action, index) => (
              <Action
                key={`${action.href}-${action.label}-${index}`}
                action={action}
                brand={brand}
              />
            ))}
        </div>
      )}
    </div>
  );
}

/**
 * Clamp a percentage to the Hero canvas.
 */
function clampPercent(value: number | undefined, fallback = 50) {
  return Math.max(0, Math.min(100, value ?? fallback));
}

/**
 * Convert a Hero element position into inline CSS.
 *
 * `x` and `y` represent the center point of the element.
 * `width` is a percentage of the Hero canvas.
 */
function heroElementStyle(
  position: HeroElementPosition | undefined,
  defaults: {
    x: number;
    y: number;
    width?: number;
    fontSize?: number;
    zIndex?: number;
  }
): CSSProperties {
  const x = clampPercent(position?.x, defaults.x);
  const y = clampPercent(position?.y, defaults.y);

  const width = position?.width ?? defaults.width;
  const fontSize =
    position?.fontSize ?? defaults.fontSize;

  return {
    position: "absolute",
    left: `${x}%`,
    top: `${y}%`,
    transform: "translate(-50%, -50%)",
    width:
      width !== undefined
        ? `${Math.max(5, Math.min(100, width))}%`
        : undefined,
    height:
      position?.height !== undefined
        ? `${Math.max(
            5,
            Math.min(100, position.height)
          )}%`
        : undefined,
    fontSize:
      fontSize !== undefined
        ? `${Math.max(10, Math.min(160, fontSize))}px`
        : undefined,
    zIndex:
      position?.zIndex ?? defaults.zIndex ?? 5,
    maxWidth: "calc(100% - 24px)",
    boxSizing: "border-box",
  };
}

/**
 * Render the Hero as a visual positioning canvas.
 *
 * Every major Hero element can be independently positioned:
 * - eyebrow
 * - heading
 * - body
 * - media
 * - buttons
 *
 * The editor stores x/y as percentages so the configuration
 * remains responsive across screen sizes.
 */
function HeroSectionBlock({
  section,
  brand,
}: {
  section: FitnessSection;
  brand: BrandTokens;
}) {
  const content = section.content;
  const hero = section.heroLayout ?? {};

  const configuredHeroHeight = Math.max(
    420,
    Math.min(1400, hero.height ?? 680)
  );

  const mediaHeight = Math.max(
    5,
    Math.min(100, hero.media?.height ?? 70)
  );

  const mediaY = clampPercent(
    hero.media?.y,
    50
  );

  const mediaBottomPercent =
    mediaY + mediaHeight / 2;

  const heroHeight = Math.min(
    2400,
    Math.ceil(
      Math.max(
        configuredHeroHeight,
        configuredHeroHeight *
          Math.max(
            1,
            mediaBottomPercent / 100
          )
      )
    )
  );

  const normalActions = (
    content.actions ?? []
  ).filter((action) => !action.position);

  const positionedActions = (
    content.actions ?? []
  ).filter((action) => action.position);

  const eyebrowStyle = heroElementStyle(
    hero.eyebrow,
    {
      x: 22,
      y: 18,
      width: 56,
      zIndex: 8,
    }
  );

  const headingStyle = heroElementStyle(
    hero.heading,
    {
      x: 28,
      y: 40,
      width: 52,
      fontSize: 64,
      zIndex: 8,
    }
  );

  const bodyStyle = heroElementStyle(
    hero.body,
    {
      x: 27,
      y: 62,
      width: 46,
      fontSize: 18,
      zIndex: 8,
    }
  );

  const actionsStyle = heroElementStyle(
    hero.actions,
    {
      x: 25,
      y: 78,
      width: 46,
      zIndex: 10,
    }
  );

  const mediaStyle = heroElementStyle(
    hero.media,
    {
      x: 76,
      y: 50,
      width: 40,
      zIndex: 1,
    }
  );

  return (
    <section
      id={section.id}
      data-layout-block={section.id}
      data-editable-section={section.id}      className={`relative isolate w-full overflow-hidden [overflow-anchor:none] ${spacingClass[section.paddingTop ?? "none"]} ${bottomSpacingClass[section.paddingBottom ?? "none"]}`}
      style={{
        backgroundColor: hasMediaSource(section.backgroundImage)
          ? section.background ?? "#F1ECE2"
          : hasMediaSource(brand.backgroundImage)
            ? "transparent"
            : section.background ?? "#F1ECE2",
        backgroundImage: hasMediaSource(section.backgroundImage)
          ? `url("${section.backgroundImage!.replaceAll('"', '\\"')}")`
          : undefined,
        backgroundSize: hasMediaSource(section.backgroundImage)
          ? "cover"
          : undefined,
        backgroundPosition: hasMediaSource(section.backgroundImage)
          ? "center"
          : undefined,
      }}
    >
      <motion.div
        {...sectionMotion(section.animation)}
        className="relative mx-auto w-full max-w-7xl overflow-visible"
        style={{
          minHeight: `${heroHeight}px`,
          height: `${heroHeight}px`,
          position: "relative",
          isolation: "isolate",
        }}
      >
        {/* EYEBROW */}
        {content.eyebrow && (
          <div
            style={eyebrowStyle}
            className="absolute"
          >
            <p
              className={`font-bold uppercase tracking-[0.18em] ${fontClass[brand.bodyFont ?? "sans"]}`}
              style={{
                color: brand.primary,
              }}
            >
              {content.eyebrow}
            </p>
          </div>
        )}

        {/* HEADLINE */}
        <div
          style={headingStyle}
          className="absolute"
        >
          <h1
            className={`text-balance font-bold leading-[0.95] tracking-tight ${fontClass[brand.headingFont ?? "sans"]}`}
            style={{
              fontSize:
                hero.heading?.fontSize ??
                64,
            }}
          >
            {content.heading}
          </h1>
        </div>

        {/* BODY */}
        {content.body && (
          <div
            style={bodyStyle}
            className="absolute"
          >
            <p
              className={`text-pretty leading-8 opacity-75 ${fontClass[brand.bodyFont ?? "sans"]}`}
              style={{
                fontSize:
                  hero.body?.fontSize ??
                  18,
              }}
            >
              {content.body}
            </p>
          </div>
        )}

        {/* NORMAL BUTTON GROUP */}
        {normalActions.length > 0 && (
          <div
            style={actionsStyle}
            className="absolute flex flex-wrap gap-3"
          >
            {normalActions.map(
              (action, index) => (
                <Action
                  key={`${action.href}-${action.label}-${index}`}
                  action={action}
                  brand={brand}
                />
              )
            )}
          </div>
        )}

        {/* MEDIA */}
        {hasMediaSource(section.media?.src) && (
          <div
            style={{ ...mediaStyle, zIndex: 1 }}
            className="absolute overflow-visible rounded-3xl"
          >
            <HeroMedia media={section.media} />
          </div>
        )}

        {/* INDIVIDUALLY POSITIONED BUTTONS */}
        {positionedActions.map(
          (action, index) => {
            const x = clampPercent(
              action.position?.x
            );

            const y = clampPercent(
              action.position?.y
            );

            return (
              <div
                key={`hero-button-${action.href}-${action.label}-${index}`}
                className="absolute"
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                  transform:
                    "translate(-50%, -50%)",
                  zIndex: 20,
                }}
              >
                <Action
                  action={action}
                  brand={brand}
                />
              </div>
            );
          }
        )}
      </motion.div>
    </section>
  );
}

/**
 * Render a Content section as a visual positioning canvas.
 *
 * The editor stores x/y as percentages, so the section remains
 * responsive while allowing the main content elements to be
 * independently positioned and resized.
 */
function ContentSectionBlock({
  section,
  brand,
}: {
  section: FitnessSection;
  brand: BrandTokens;
}) {
  const content = section.content;
  const layout = section.contentLayout ?? {};

  const contentHeight = Math.max(
    420,
    Math.min(1400, layout.height ?? 620)
  );

  const normalActions = (content.actions ?? []).filter(
    (action) => !action.position
  );

  const positionedActions = (content.actions ?? []).filter(
    (action) => action.position
  );

  const eyebrowStyle = heroElementStyle(layout.eyebrow, {
    x: 20,
    y: 17,
    width: 55,
    zIndex: 8,
  });

  const headingStyle = heroElementStyle(layout.heading, {
    x: 25,
    y: 35,
    width: 48,
    fontSize: 52,
    zIndex: 8,
  });

  const bodyStyle = heroElementStyle(layout.body, {
    x: 25,
    y: 55,
    width: 45,
    fontSize: 18,
    zIndex: 8,
  });

  const bulletsStyle = heroElementStyle(layout.bullets, {
    x: 25,
    y: 73,
    width: 45,
    zIndex: 7,
  });

  const actionsStyle = heroElementStyle(layout.actions, {
    x: 25,
    y: 88,
    width: 45,
    zIndex: 10,
  });

  const mediaStyle = heroElementStyle(layout.media, {
    x: 76,
    y: 50,
    width: 40,
    zIndex: 4,
  });

  const statStyle = heroElementStyle(layout.stat, {
    x: 25,
    y: 84,
    width: 40,
    zIndex: 8,
  });

  return (
    <section
      id={section.id}
      data-layout-block={section.id}
      className={`relative isolate w-full overflow-hidden ${spacingClass[section.paddingTop ?? "lg"]} ${bottomSpacingClass[section.paddingBottom ?? "lg"]}`}
      style={{
        backgroundColor: hasMediaSource(section.backgroundImage)
          ? section.background
          : hasMediaSource(brand.backgroundImage)
            ? "transparent"
            : section.background,
        backgroundImage: hasMediaSource(section.backgroundImage)
          ? `url("${section.backgroundImage!.replaceAll('"', '\\"')}")`
          : undefined,
        backgroundSize: hasMediaSource(section.backgroundImage)
          ? "cover"
          : undefined,
        backgroundPosition: hasMediaSource(section.backgroundImage)
          ? "center"
          : undefined,
      }}
    >
      <motion.div
        {...sectionMotion(section.animation)}
        className="relative mx-auto w-full max-w-7xl overflow-visible px-5 sm:px-8"
        style={{
          minHeight: `${contentHeight}px`,
          height: `${contentHeight}px`,
        }}
      >
        {/* EYEBROW */}
        {content.eyebrow && (
          <div style={eyebrowStyle} className="absolute">
            <p
              className={`font-bold uppercase tracking-[0.18em] ${fontClass[brand.bodyFont ?? "sans"]}`}
              style={{ color: brand.primary }}
            >
              {content.eyebrow}
            </p>
          </div>
        )}

        {/* HEADING */}
        <div style={headingStyle} className="absolute">
          <h2
            className={`text-balance font-bold leading-[0.95] tracking-tight ${fontClass[brand.headingFont ?? "sans"]}`}
            style={{
              fontSize: layout.heading?.fontSize ?? 52,
            }}
          >
            {content.heading}
          </h2>
        </div>

        {/* BODY */}
        {content.body && (
          <div style={bodyStyle} className="absolute">
            <p
              className={`text-pretty leading-8 opacity-75 ${fontClass[brand.bodyFont ?? "sans"]}`}
              style={{
                fontSize: layout.body?.fontSize ?? 18,
              }}
            >
              {content.body}
            </p>
          </div>
        )}

        {/* BULLETS */}
        {content.bullets && content.bullets.length > 0 && (
          <div style={bulletsStyle} className="absolute">
            <ul className="grid w-full gap-3 sm:grid-cols-2">
              {content.bullets.map((bullet, index) => (
                <li
                  key={`${bullet}-${index}`}
                  className="flex min-h-[48px] items-center gap-3 text-sm font-medium"
                >
                  <span
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs text-white"
                    style={{
                      backgroundColor: brand.primary,
                    }}
                  >
                    ✓
                  </span>
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* STAT */}
        {content.stat && (
          <div
            style={statStyle}
            className="absolute border-l-2 pl-5"
            >
            <p className="text-3xl font-bold">
              {content.stat.value}
            </p>
            <p className="mt-1 text-sm opacity-65">
              {content.stat.label}
            </p>
          </div>
        )}

        {/* BUTTON GROUP */}
        {normalActions.length > 0 && (
          <div
            style={actionsStyle}
            className="absolute flex flex-wrap gap-3"
          >
            {normalActions.map((action, index) => (
              <Action
                key={`${action.href}-${action.label}-${index}`}
                action={action}
                brand={brand}
              />
            ))}
          </div>
        )}

        {/* MEDIA */}
        {hasMediaSource(section.media?.src) && (
          <div
            style={mediaStyle}
            className="absolute overflow-hidden rounded-3xl"
          >
            <SectionMedia
              media={section.media}
              animation={section.animation}
            />
          </div>
        )}

        {/* INDIVIDUALLY POSITIONED BUTTONS */}
        {positionedActions.map((action, index) => {
          const x = clampPercent(action.position?.x);
          const y = clampPercent(action.position?.y);

          return (
            <div
              key={`content-button-${action.href}-${action.label}-${index}`}
              className="absolute"
              style={{
                left: `${x}%`,
                top: `${y}%`,
                transform: "translate(-50%, -50%)",
                zIndex: 20,
              }}
            >
              <Action action={action} brand={brand} />
            </div>
          );
        })}

        {/* CARDS */}
        {content.cards && content.cards.length > 0 && (
          <div
            style={{
              ...heroElementStyle(layout.cards, {
                x: 75,
                y: 82,
                width: 42,
                zIndex: 6,
              }),
            }}
            className="absolute grid grid-cols-1 gap-4 sm:grid-cols-2"
          >
            {content.cards.slice(0, 4).map((card, index) => (
              <article
                key={`${card.title}-${index}`}
                className="rounded-2xl bg-white/80 p-5 shadow-sm"
              >
                {hasMediaSource(card.media?.src) && (
                  <div className="mb-4 overflow-hidden rounded-xl">
                    <SectionMedia
                      media={card.media}
                      animation={section.animation}
                    />
                  </div>
                )}
                <h3 className="font-bold">{card.title}</h3>
                {card.price && (
                  <p
                    className="mt-2 text-2xl font-bold"
                    style={{ color: brand.primary }}
                  >
                    {card.price}
                  </p>
                )}
                <p className="mt-2 text-sm leading-6 opacity-70">
                  {card.text}
                </p>
              </article>
            ))}
          </div>
        )}
      </motion.div>
    </section>
  );
}

/**
 * Render a complete section.
 *
 * Hero sections use a dedicated absolute-positioned
 * visual canvas. Other sections retain the existing
 * layout system.
 */
function FitnessSectionBlock({
  section,
  brand,
}: {
  section: FitnessSection;
  brand: BrandTokens;
}) {
  if (section.isHidden) return null;

  if (section.type === ("hero" as SectionType)) {
    return (
      <HeroSectionBlock
        section={section}
        brand={brand}
      />
    );
  }

  if (section.type === "content") {
    return (
      <ContentSectionBlock
        section={section}
        brand={brand}
      />
    );
  }

  const centered =
    section.layout === "centeredVertical";

  const textFirst =
    section.layout !== "textRightImageLeft";

  const content = (
    <SectionContent
      content={section.content}
      brand={brand}
    />
  );

  const media =
    section.media && (
      <SectionMedia
        media={section.media}
        animation={section.animation}
      />
    );

  const positionedActions =
    section.type === ("hero" as SectionType)
      ? (section.content.actions ?? []).filter(
          (action) => action.position
        )
      : [];

  return (
    <section
      id={section.id}
      data-layout-block={section.id}
      className={`relative overflow-x-hidden ${spacingClass[section.paddingTop ?? "lg"]} ${bottomSpacingClass[section.paddingBottom ?? "lg"]}`}
      style={{
        backgroundColor: hasMediaSource(section.backgroundImage)
          ? section.background
          : hasMediaSource(brand.backgroundImage)
            ? "transparent"
            : section.background,

        backgroundImage: hasMediaSource(section.backgroundImage)
          ? `url("${section.backgroundImage!.replaceAll('"', '\\"')}")`
          : undefined,

        backgroundSize: hasMediaSource(section.backgroundImage)
          ? "cover"
          : undefined,

        backgroundPosition: hasMediaSource(section.backgroundImage)
          ? "center"
          : undefined,
      }}
    >
      <motion.div
        {...sectionMotion(section.animation)}
        className={`mx-auto grid w-full max-w-7xl gap-10 px-5 sm:px-8 ${
          centered
            ? "max-w-3xl text-center"
            : "items-center md:grid-cols-2 md:gap-16 lg:gap-24"
        }`}
      >
        {section.type === "pricing" ||
        section.type === "testimonials" ||
        section.type === "faq" ||
        section.type === "beforeAfter" ? (
          <SpecialSection
            section={section}
            brand={brand}
          />
        ) : centered ? (
          <div className="mx-auto flex max-w-2xl flex-col items-center [&>div]:items-center">
            {content}

            {media && (
              <div className="mt-10 w-full">
                {media}
              </div>
            )}
          </div>
        ) : (
          <>
            <div
              className={
                textFirst
                  ? "md:order-1"
                  : "md:order-2"
              }
            >
              {content}
            </div>

            {media && (
              <div
                className={
                  textFirst
                    ? "md:order-2"
                    : "md:order-1"
                }
              >
                {media}
              </div>
            )}
          </>
        )}
      </motion.div>

      {/* 
        FREE-POSITIONED HERO BUTTONS

        X = horizontal percentage
        Y = vertical percentage

        Example:
        x: 20, y: 30
        means 20% from the left and 30% from the top.
      */}
      {positionedActions.length > 0 && (
        <div className="pointer-events-none absolute inset-0 z-20">
          {positionedActions.map((action, index) => {
            const x = Math.max(
              0,
              Math.min(100, action.position?.x ?? 50)
            );

            const y = Math.max(
              0,
              Math.min(100, action.position?.y ?? 50)
            );

            return (
              <div
                key={`positioned-${action.href}-${action.label}-${index}`}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${x}%`,
                  top: `${y}%`,
                }}
              >
                <Action
                  action={action}
                  brand={brand}
                />
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}


function BeforeAfterMedia({
  media,
  label,
}: {
  media?: MediaAsset;
  label: string;
}) {
  if (!media) {
    return (
      <div className="flex aspect-[4/5] items-center justify-center bg-stone-100 text-xs font-semibold uppercase tracking-wider opacity-50">
        {label}
      </div>
    );
  }

  if (
    media.kind === "video" ||
    /\.(mp4|webm|ogg|mov)(?:\?.*)?$/i.test(media.src)
  ) {
    return (
      <video
        src={media.src}
        className="h-full w-full object-cover"
        controls
        playsInline
        muted
        preload="metadata"
        aria-label={media.alt || label}
      />
    );
  }

  return (
    <Image
      src={media.src}
      alt={media.alt || label}
      fill
      sizes="(max-width: 767px) 50vw, 20vw"
      className={media.transparent ? "object-contain" : "object-cover"}
      style={{ objectPosition: media.focalPoint ?? "center" }}
    />
  );
}

function BeforeAfterCardView({
  card,
  index,
  brand,
}: {
  card: BeforeAfterCard;
  index: number;
  brand: BrandTokens;
}) {
  return (
    <article className="overflow-hidden rounded-3xl bg-white shadow-sm">
      <div className="grid grid-cols-2">
        <div className="relative aspect-[4/5] overflow-hidden bg-stone-100">
          <BeforeAfterMedia media={card.before} label="Before" />
          <span className="absolute left-2 top-2 rounded-full bg-black/70 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
            Before
          </span>
        </div>
        <div className="relative aspect-[4/5] overflow-hidden bg-stone-100">
          <BeforeAfterMedia media={card.after} label="After" />
          <span
            className="absolute right-2 top-2 rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-white"
            style={{ backgroundColor: brand.primary }}
          >
            After
          </span>
        </div>
      </div>

      <div className="p-5">
        <p
          className="text-[10px] font-bold uppercase tracking-[0.18em]"
          style={{ color: brand.primary }}
        >
          Transformation {index + 1}
        </p>
        <h3 className="mt-2 text-lg font-bold">{card.title}</h3>
        <p className="mt-2 text-sm leading-6 opacity-70">{card.text}</p>
      </div>
    </article>
  );
}

function BeforeAfterSection({
  section,
  brand,
}: {
  section: FitnessSection;
  brand: BrandTokens;
}) {
  const cards = section.content.beforeAfterCards?.length
    ? section.content.beforeAfterCards
    : (section.content.cards ?? []).map((card, index) => ({
        id: `legacy-${index}`,
        title: card.title,
        text: card.text,
        before: card.media,
      }));

  const layout = section.beforeAfterLayout ?? {};
  const height = Math.max(520, Math.min(1600, layout.height ?? 760));
  const mode = section.content.beforeAfterStyle ?? "grid";

  const [visibleCount, setVisibleCount] = useState(5);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (mode !== "infiniteScroll" || cards.length < 1) return;

    const container = scrollRef.current;
    if (!container) return;

    let frame = 0;
    let pausedUntil = 0;
    const speed = 0.45;

    const recenter = () => {
      const cycle = container.scrollWidth / 3;
      if (!cycle) return;

      if (container.scrollLeft < cycle * 0.5) {
        container.scrollLeft += cycle;
      } else if (container.scrollLeft > cycle * 1.5) {
        container.scrollLeft -= cycle;
      }
    };

    requestAnimationFrame(() => {
      const cycle = container.scrollWidth / 3;
      if (cycle > 0) container.scrollLeft = cycle;
    });

    const tick = (time: number) => {
      if (time >= pausedUntil) {
        container.scrollLeft += speed;
        recenter();
      }
      frame = requestAnimationFrame(tick);
    };

    const pause = () => {
      pausedUntil = performance.now() + 1400;
    };

    container.addEventListener("pointerdown", pause);
    container.addEventListener("wheel", pause, { passive: true });
    container.addEventListener("touchstart", pause, { passive: true });
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      container.removeEventListener("pointerdown", pause);
      container.removeEventListener("wheel", pause);
      container.removeEventListener("touchstart", pause);
    };
  }, [mode, cards.length]);

  const moveInfinite = (direction: "left" | "right") => {
    const container = scrollRef.current;
    if (!container) return;

    const cycle = container.scrollWidth / 3;
    if (cycle > 0) {
      if (container.scrollLeft < cycle * 0.5) {
        container.scrollLeft += cycle;
      } else if (container.scrollLeft > cycle * 1.5) {
        container.scrollLeft -= cycle;
      }
    }

    container.scrollBy({
      left: direction === "right" ? 380 : -380,
      behavior: "smooth",
    });
  };

  const styleFor = (
    element: "eyebrow" | "heading" | "body" | "cards" | "controls",
    defaults: { x: number; y: number; width?: number; fontSize?: number }
  ): CSSProperties => {
    const position = layout[element] ?? defaults;
    return {
      position: "absolute",
      left: `${clampPercent(position.x, defaults.x)}%`,
      top: `${clampPercent(position.y, defaults.y)}%`,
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

  const headingContent = (
    <>
      {section.content.eyebrow && (
        <div style={styleFor("eyebrow", { x: 50, y: 10, width: 70 })}>
          <p
            className="text-xs font-bold uppercase tracking-[0.18em]"
            style={{ color: brand.primary }}
          >
            {section.content.eyebrow}
          </p>
        </div>
      )}

      <div style={styleFor("heading", { x: 50, y: 18, width: 70, fontSize: 42 })}>
        <h2 className="font-bold leading-tight">{section.content.heading}</h2>
      </div>

      {section.content.body && (
        <div style={styleFor("body", { x: 50, y: 29, width: 65, fontSize: 16 })}>
          <p className="leading-7 opacity-70">{section.content.body}</p>
        </div>
      )}
    </>
  );

  const cardStyle = styleFor("cards", { x: 50, y: 64, width: 92 });

  return (
    <section
      id={section.id}
      data-layout-block={section.id}
      className="relative isolate w-full overflow-hidden"
      style={{
        minHeight: `${height}px`,
        height: `${height}px`,
        backgroundColor: hasMediaSource(section.backgroundImage)
          ? section.background
          : hasMediaSource(brand.backgroundImage)
            ? "transparent"
            : section.background,
        backgroundImage: hasMediaSource(section.backgroundImage)
          ? `url("${section.backgroundImage!.replaceAll('"', '\\"')}")`
          : undefined,
        backgroundSize: hasMediaSource(section.backgroundImage) ? "cover" : undefined,
        backgroundPosition: hasMediaSource(section.backgroundImage) ? "center" : undefined,
      }}
    >
      {headingContent}

      <div
        style={cardStyle}
        className={mode === "infiniteScroll" ? "overflow-visible" : ""}
      >
        {mode === "infiniteScroll" ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => moveInfinite("left")}
              aria-label="Scroll transformations left"
              className="absolute -left-4 top-1/2 z-30 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white text-xl shadow-lg"
            >
              ←
            </button>

            <div
              ref={scrollRef}
              className="flex gap-5 overflow-x-auto overscroll-contain scroll-smooth pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {[...cards, ...cards, ...cards].map((card, index) => (
                <div
                  key={`${card.id ?? card.title}-${index}`}
                  className="w-[min(78vw,340px)] shrink-0"
                >
                  <BeforeAfterCardView
                    card={card}
                    index={index % Math.max(cards.length, 1)}
                    brand={brand}
                  />
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => moveInfinite("right")}
              aria-label="Scroll transformations right"
              className="absolute -right-4 top-1/2 z-30 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white text-xl shadow-lg"
            >
              →
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5">
              {cards.slice(0, visibleCount).map((card, index) => (
                <BeforeAfterCardView
                  key={`${card.id ?? card.title}-${index}`}
                  card={card}
                  index={index}
                  brand={brand}
                />
              ))}
            </div>

            {visibleCount < cards.length && (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  onClick={() =>
                    setVisibleCount((current) =>
                      Math.min(current + 5, cards.length)
                    )
                  }
                  className="min-h-[48px] rounded-full px-7 text-sm font-bold text-white shadow-lg"
                  style={{ backgroundColor: brand.primary }}
                >
                  View All
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {mode === "infiniteScroll" && (
        <div style={styleFor("controls", { x: 50, y: 92, width: 30 })} />
      )}
    </section>
  );
}

function SpecialSection({
  section,
  brand,
}: {
  section: FitnessSection;
  brand: BrandTokens;
}) {
  if (section.type === "beforeAfter") {
    return (
      <BeforeAfterSection
        section={section}
        brand={brand}
      />
    );
  }

  const cards = section.content.cards ?? [];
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
  ): CSSProperties => {
    const position = layout[element] ?? defaults;

    return {
      position: "absolute",
      left: `${clampPercent(position.x, defaults.x)}%`,
      top: `${clampPercent(position.y, defaults.y)}%`,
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

  return (
    <div
      className="relative w-full overflow-hidden"
      style={{
        minHeight: `${height}px`,
        height: `${height}px`,
      }}
    >
      <div
        className="relative mx-auto h-full w-full max-w-7xl px-5 sm:px-8"
        style={{
          minHeight: `${height}px`,
          height: `${height}px`,
        }}
      >
        {section.content.eyebrow && (
          <div
            style={styleFor("eyebrow", {
              x: 20,
              y: 15,
              width: 55,
            })}
          >
            <p
              className={`text-sm font-bold uppercase tracking-[0.18em] ${fontClass[brand.bodyFont ?? "sans"]}`}
              style={{ color: brand.primary }}
            >
              {section.content.eyebrow}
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
            className={`text-balance font-bold tracking-tight ${fontClass[brand.headingFont ?? "sans"]}`}
          >
            {section.content.heading}
          </h2>
        </div>

        {section.content.body && (
          <div
            style={styleFor("body", {
              x: 50,
              y: 39,
              width: 60,
              fontSize: 16,
            })}
          >
            <p
              className={`text-pretty leading-7 opacity-70 ${fontClass[brand.bodyFont ?? "sans"]}`}
            >
              {section.content.body}
            </p>
          </div>
        )}

        {section.content.actions &&
          section.content.actions.length > 0 && (
            <div
              style={styleFor("actions", {
                x: 50,
                y: 51,
                width: 55,
              })}
              className="flex flex-wrap gap-3"
            >
              {section.content.actions.map(
                (action, index) => (
                  <Action
                    key={`${action.href}-${action.label}-${index}`}
                    action={action}
                    brand={brand}
                  />
                )
              )}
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
              <details
                key={card.title}
                className="group rounded-2xl bg-white/70 p-5 shadow-sm"
              >
                <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between font-semibold">
                  {card.title}
                  <span className="ml-4 text-xl group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="pt-3 leading-7 opacity-70">
                  {card.text}
                </p>
              </details>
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
                    style={{ color: brand.primary }}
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
    </div>
  );
}

/**
 * Render a complete fitness marketing page
 * from a serializable CMS/API configuration.
 */
export function FitnessPageLayout({
  config,
}: {
  config: FitnessPageConfig;
}): ReactNode {
  return (
    <main
      id="top"
      data-generated-page-scroll
      className={`min-h-screen w-full overflow-x-hidden overflow-y-visible pt-[92px] ${fontClass[config.brand.bodyFont ?? "sans"]}`}
      style={{
        backgroundColor: config.brand.background,

        backgroundImage: hasMediaSource(config.brand.backgroundImage)
          ? `url("${config.brand.backgroundImage.replaceAll('"', '\\"')}")`
          : undefined,

        backgroundSize: config.brand.backgroundImage
          ? "cover"
          : undefined,

        backgroundPosition: config.brand.backgroundImage
          ? "center"
          : undefined,

        backgroundAttachment: config.brand.backgroundImage
          ? "fixed"
          : undefined,

        color: config.brand.foreground,
      }}
    >
      <PageNavigation brand={config.brand} />

      {config.sections.map((section) => (
        <FitnessSectionBlock
          key={section.id}
          section={section}
          brand={config.brand}
        />
      ))}
    </main>
  );
}