"use client";

import { useEffect, useRef } from "react";

import { parseDuration } from "@/lib/slider";

import { PICTURES, REGION_VIEWS, pictureRatio } from "./geometry";
import type { Globe, GlobeLayout } from "./renderer";

/**
 * Footer.globe (C-21, DR-503, DR-505): lines of latitude, behind the text, with no content.
 * The server sends the still picture, a CSS mask (footer-globe). Near the screen the moving
 * globe, an SVG, loads and takes its place in the same view, then spins while it is on the
 * screen. The still picture stays with reduced motion.
 *
 * A link with data-region in the same Footer turns the globe to its region while the pointer or
 * the focus is on it (the pointer first), and holds it there. The still globe does not turn.
 *
 * data-globe on the element is "live" while the moving globe shows.
 */
export function FooterGlobe() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || !("IntersectionObserver" in window)) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    let near = false;
    let onScreen = false;
    let gone = false;
    // One load at a time; a new run makes the older one stop.
    let run = 0;
    let globe: Globe | null = null;
    let svg: SVGSVGElement | null = null;

    // The region links under the pointer and with the focus.
    const footer = element.closest("footer");
    let pointed: string | undefined;
    let focused: string | undefined;
    const face = () => {
      const region = pointed ?? focused;
      globe?.face((region && REGION_VIEWS[region]) || null);
    };
    const regionOf = (target: EventTarget | null) =>
      target instanceof Element
        ? target.closest<HTMLElement>("[data-region]")?.dataset.region
        : undefined;
    // relatedTarget is where the pointer or the focus goes, so that the globe turns straight
    // from one region to the next.
    const onPointer = (event: PointerEvent) => {
      pointed = regionOf(
        event.type === "pointerover" ? event.target : event.relatedTarget,
      );
      face();
    };
    const onFocus = (event: FocusEvent) => {
      const { type, target } = event;
      // A click gives the focus with no outline: it does not hold the globe.
      focused =
        type === "focusin" &&
        target instanceof Element &&
        target.matches(":focus-visible")
          ? regionOf(target)
          : undefined;
      face();
    };

    const play = () => {
      if (onScreen && !document.hidden) globe?.start();
      else globe?.stop();
    };
    const toStill = () => {
      run++;
      globe?.stop();
      globe = null;
      svg?.remove();
      svg = null;
      delete element.dataset.globe;
    };
    const toLive = async () => {
      if (globe || gone || !near || reduced.matches) return;
      const mine = ++run;
      const renderer = await import("./renderer").catch(() => null);
      const layout = readLayout(element);
      if (!renderer || !layout || mine !== run || gone) return;
      svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "block size-full");
      globe = renderer.createGlobe(svg, layout, turnDuration(element));
      element.append(svg);
      element.dataset.globe = "live";
      face();
      play();
    };

    const nearObserver = new IntersectionObserver(
      (entries) => {
        near = entries.at(-1)!.isIntersecting; // the last one is the state now
        if (near) void toLive();
      },
      { rootMargin: "100% 0px" },
    );
    const screenObserver = new IntersectionObserver((entries) => {
      onScreen = entries.at(-1)!.isIntersecting;
      play();
    });
    const sizeObserver = new ResizeObserver(() => {
      const layout = globe && readLayout(element);
      if (layout) globe?.resize(layout);
    });
    const onReduced = () => {
      if (reduced.matches) toStill();
      else void toLive();
    };

    nearObserver.observe(element);
    screenObserver.observe(element);
    sizeObserver.observe(element);
    footer?.addEventListener("pointerover", onPointer);
    footer?.addEventListener("pointerout", onPointer);
    footer?.addEventListener("focusin", onFocus);
    footer?.addEventListener("focusout", onFocus);
    document.addEventListener("visibilitychange", play);
    reduced.addEventListener("change", onReduced);
    return () => {
      gone = true;
      nearObserver.disconnect();
      screenObserver.disconnect();
      sizeObserver.disconnect();
      footer?.removeEventListener("pointerover", onPointer);
      footer?.removeEventListener("pointerout", onPointer);
      footer?.removeEventListener("focusin", onFocus);
      footer?.removeEventListener("focusout", onFocus);
      document.removeEventListener("visibilitychange", play);
      reduced.removeEventListener("change", onReduced);
      toStill();
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 footer-globe text-(--color-footer-muted)"
      data-footer-globe
    />
  );
}

/** --duration-globe-turn, in milliseconds. */
function turnDuration(element: HTMLElement): number {
  const value = getComputedStyle(element).getPropertyValue(
    "--duration-globe-turn",
  );
  return parseDuration(value) ?? 0;
}

/** The size of the still globe that shows now, from its mask (components.css). */
function readLayout(element: HTMLElement): GlobeLayout | null {
  const style = getComputedStyle(element);
  const mask = style.getPropertyValue("--footer-globe-mask");
  const picture = PICTURES.find(({ name }) => mask.includes(`${name}.`));
  const { width, height } = element.getBoundingClientRect();
  const maskWidth = parseFloat(style.maskSize);
  if (!picture || !width || !height || !(maskWidth > 0)) return null;
  return { picture, radius: maskWidth / pictureRatio(picture), width, height };
}
