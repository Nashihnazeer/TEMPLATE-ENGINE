import type { CSSProperties } from "react";

export type ResponsiveBreakpoint = "desktop" | "tablet" | "mobile";

export interface ResponsiveElementOverrides {
  desktop?: Partial<PositionedElement>;
  tablet?: Partial<PositionedElement>;
  mobile?: Partial<PositionedElement>;
}

export interface PositionedElement {
  x: number;
  y: number;
  width?: number;
  height?: number;
  scale?: number;
  fontSize?: number;
  zIndex?: number;
  responsive?: ResponsiveElementOverrides;
}

export interface PositionDefaults {
  x: number;
  y: number;
  width?: number;
  height?: number;
  scale?: number;
  fontSize?: number;
  zIndex?: number;
}

const clamp = (value: number | undefined, fallback: number) =>
  Math.max(0, Math.min(100, value ?? fallback));

const clampSize = (value: number | undefined, fallback?: number) =>
  value === undefined && fallback === undefined
    ? undefined
    : Math.max(1, Math.min(100, value ?? fallback ?? 1));

const clampScale = (value: number | undefined, fallback = 1) =>
  Math.max(0.25, Math.min(3, value ?? fallback));

const clampFont = (value: number | undefined, fallback?: number) =>
  value === undefined && fallback === undefined
    ? undefined
    : Math.max(8, Math.min(160, value ?? fallback ?? 16));

function mergePosition(
  base: PositionedElement | undefined,
  breakpoint: ResponsiveBreakpoint,
  defaults: PositionDefaults
): Required<Pick<PositionedElement, "x" | "y">> &
  Omit<PositionedElement, "x" | "y" | "responsive"> {
  const override = base?.responsive?.[breakpoint] ?? {};
  return {
    x: clamp(override.x ?? base?.x, defaults.x),
    y: clamp(override.y ?? base?.y, defaults.y),
    width: clampSize(override.width ?? base?.width, defaults.width),
    height: clampSize(override.height ?? base?.height, defaults.height),
    scale: clampScale(override.scale ?? base?.scale, defaults.scale ?? 1),
    fontSize: clampFont(override.fontSize ?? base?.fontSize, defaults.fontSize),
    zIndex: override.zIndex ?? base?.zIndex ?? defaults.zIndex ?? 1,
  };
}

export function resolvePosition(
  position: PositionedElement | undefined,
  defaults: PositionDefaults,
  breakpoint: ResponsiveBreakpoint
) {
  return mergePosition(position, breakpoint, defaults);
}

type ResponsiveCSSProperties = CSSProperties & Record<`--${string}`, string>;

/**
 * Shared visual positioning style used by both the editor preview and the
 * generated webpage. X/Y are the centre point of the element within the
 * section canvas. Breakpoint overrides inherit from the base value.
 */
export function responsivePositionStyle(
  position: PositionedElement | undefined,
  defaults: PositionDefaults
): ResponsiveCSSProperties {
  const mobile = mergePosition(position, "mobile", defaults);
  const tablet = mergePosition(position, "tablet", defaults);
  const desktop = mergePosition(position, "desktop", defaults);

  return {
    position: "absolute",
    left: "var(--pb-x)",
    top: "var(--pb-y)",
    width:
      mobile.width !== undefined
        ? "var(--pb-width)"
        : undefined,
    height:
      mobile.height !== undefined
        ? "var(--pb-height)"
        : undefined,
    transform: "translate(-50%, -50%) scale(var(--pb-scale))",
    fontSize:
      mobile.fontSize !== undefined
        ? "var(--pb-font-size)"
        : undefined,
    zIndex: mobile.zIndex,
    maxWidth: "calc(100% - 24px)",
    boxSizing: "border-box",
    "--pb-x-mobile": `${mobile.x}%`,
    "--pb-y-mobile": `${mobile.y}%`,
    "--pb-width-mobile": mobile.width !== undefined ? `${mobile.width}%` : "auto",
    "--pb-height-mobile": mobile.height !== undefined ? `${mobile.height}%` : "auto",
    "--pb-scale-mobile": `${mobile.scale}`,
    "--pb-font-size-mobile": mobile.fontSize !== undefined ? `${mobile.fontSize}px` : "inherit",
    "--pb-z-mobile": `${mobile.zIndex}`,
    "--pb-x-tablet": `${tablet.x}%`,
    "--pb-y-tablet": `${tablet.y}%`,
    "--pb-width-tablet": tablet.width !== undefined ? `${tablet.width}%` : "auto",
    "--pb-height-tablet": tablet.height !== undefined ? `${tablet.height}%` : "auto",
    "--pb-scale-tablet": `${tablet.scale}`,
    "--pb-font-size-tablet": tablet.fontSize !== undefined ? `${tablet.fontSize}px` : "inherit",
    "--pb-z-tablet": `${tablet.zIndex}`,
    "--pb-x-desktop": `${desktop.x}%`,
    "--pb-y-desktop": `${desktop.y}%`,
    "--pb-width-desktop": desktop.width !== undefined ? `${desktop.width}%` : "auto",
    "--pb-height-desktop": desktop.height !== undefined ? `${desktop.height}%` : "auto",
    "--pb-scale-desktop": `${desktop.scale}`,
    "--pb-font-size-desktop": desktop.fontSize !== undefined ? `${desktop.fontSize}px` : "inherit",
    "--pb-z-desktop": `${desktop.zIndex}`,
    "--pb-x": "var(--pb-x-mobile)",
    "--pb-y": "var(--pb-y-mobile)",
    "--pb-width": "var(--pb-width-mobile)",
    "--pb-height": "var(--pb-height-mobile)",
    "--pb-scale": "var(--pb-scale-mobile)",
    "--pb-font-size": "var(--pb-font-size-mobile)",
  };
}

export function responsivePositionClass(extra = "") {
  return `pb-responsive-position ${extra}`.trim();
}

export function responsiveCanvasHeight(
  baseHeight: number,
  positions: Array<PositionedElement | undefined>,
  minimum = 320,
  maximum = 2400
): CSSProperties & Record<`--${string}`, string> {
  const calcHeight = (breakpoint: ResponsiveBreakpoint) => {
    const base = Math.max(minimum, Math.min(maximum, baseHeight));
    let required = base;

    for (const position of positions) {
      if (!position) continue;
      const resolved = mergePosition(position, breakpoint, {
        x: 50,
        y: 50,
        width: 20,
        height: 0,
      });
      const bottom = resolved.y + (resolved.height ?? 0) / 2;
      if (bottom > 100) {
        required = Math.max(required, base * (bottom / 100));
      }
    }

    return Math.min(maximum, Math.ceil(required));
  };

  const mobile = calcHeight("mobile");
  const tablet = calcHeight("tablet");
  const desktop = calcHeight("desktop");

  return {
    minHeight: "var(--pb-canvas-height)",
    height: "auto",
    "--pb-canvas-height-mobile": `${mobile}px`,
    "--pb-canvas-height-tablet": `${tablet}px`,
    "--pb-canvas-height-desktop": `${desktop}px`,
    "--pb-canvas-height": "var(--pb-canvas-height-mobile)",
  };
}

export const responsiveLayoutStyles = `
[style*="--pb-x-mobile"] { left: var(--pb-x-mobile); top: var(--pb-y-mobile); width: var(--pb-width-mobile); height: var(--pb-height-mobile); transform: translate(-50%, -50%) scale(var(--pb-scale-mobile)); font-size: var(--pb-font-size-mobile); z-index: var(--pb-z-mobile); }
@media (min-width: 768px) { [style*="--pb-x-mobile"] { left: var(--pb-x-tablet); top: var(--pb-y-tablet); width: var(--pb-width-tablet); height: var(--pb-height-tablet); transform: translate(-50%, -50%) scale(var(--pb-scale-tablet)); font-size: var(--pb-font-size-tablet); z-index: var(--pb-z-tablet); } }
@media (min-width: 1024px) { [style*="--pb-x-mobile"] { left: var(--pb-x-desktop); top: var(--pb-y-desktop); width: var(--pb-width-desktop); height: var(--pb-height-desktop); transform: translate(-50%, -50%) scale(var(--pb-scale-desktop)); font-size: var(--pb-font-size-desktop); z-index: var(--pb-z-desktop); } }
[style*="--pb-canvas-height-mobile"] { min-height: var(--pb-canvas-height-mobile); height: auto; }
@media (min-width: 768px) { [style*="--pb-canvas-height-mobile"] { min-height: var(--pb-canvas-height-tablet); } }
@media (min-width: 1024px) { [style*="--pb-canvas-height-mobile"] { min-height: var(--pb-canvas-height-desktop); } }
`;
