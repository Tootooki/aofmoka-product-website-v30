/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import { amazonLink, products, productSizes, type Product } from "./products";
import { LogoHeader } from "./LogoHeader";

type PopoverState = {
  product: Product;
  pointerX: number;
  pointerY: number;
  left: number;
  top: number;
  phase: "open" | "closing";
};

const POPOVER_WIDTH = 600;
const MOBILE_POPOVER_WIDTH = 300;
const POPOVER_HEIGHT = 160;
const POPOVER_GAP = 16;
const VIEWPORT_EDGE = 12;
const MOBILE_VIEWPORT_EDGE = 16;
const MOBILE_BREAKPOINT = 640;
const POPOVER_EXIT_MS = 180;

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum);
}

function popoverPosition(pointerX: number, pointerY: number) {
  const isMobile = window.innerWidth <= MOBILE_BREAKPOINT;
  const edge = isMobile ? MOBILE_VIEWPORT_EDGE : VIEWPORT_EDGE;
  const preferredWidth = isMobile ? MOBILE_POPOVER_WIDTH : POPOVER_WIDTH;
  const width = Math.min(preferredWidth, window.innerWidth - (edge * 2));
  const height = POPOVER_HEIGHT;
  const preferredLeft = pointerX + POPOVER_GAP;
  const preferredTop = pointerY + POPOVER_GAP;
  const left = preferredLeft + width > window.innerWidth - edge
    ? pointerX - width - POPOVER_GAP
    : preferredLeft;
  const top = preferredTop + height > window.innerHeight - edge
    ? pointerY - height - POPOVER_GAP
    : preferredTop;

  return {
    left: clamp(left, edge, window.innerWidth - width - edge),
    top: clamp(top, edge, window.innerHeight - height - edge),
  };
}

export default function Home() {
  const [popover, setPopover] = useState<PopoverState | null>(null);
  const closeTimer = useRef<ReturnType<typeof window.setTimeout> | null>(null);
  const pendingPopover = useRef<Omit<PopoverState, "phase"> | null>(null);

  useEffect(() => {
    const reposition = () => {
      setPopover((current) => current ? {
        ...current,
        ...popoverPosition(current.pointerX, current.pointerY),
      } : current);
    };

    window.addEventListener("resize", reposition);
    return () => {
      window.removeEventListener("resize", reposition);
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    };
  }, []);

  const closeOrSwitchPopover = (next: Omit<PopoverState, "phase"> | null) => {
    pendingPopover.current = next;
    if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
    setPopover((current) => current ? { ...current, phase: "closing" } : null);
    closeTimer.current = window.setTimeout(() => {
      const queued = pendingPopover.current;
      pendingPopover.current = null;
      closeTimer.current = null;
      setPopover(queued ? { ...queued, phase: "open" } : null);
    }, POPOVER_EXIT_MS);
  };

  const toggleSizePopover = (event: ReactMouseEvent<HTMLButtonElement>, product: Product) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    const pointerX = event.clientX || bounds.left + (bounds.width / 2);
    const pointerY = event.clientY || bounds.top + (bounds.height / 2);
    const next = { product, pointerX, pointerY, ...popoverPosition(pointerX, pointerY) };

    if (!popover) {
      if (closeTimer.current !== null) window.clearTimeout(closeTimer.current);
      pendingPopover.current = null;
      setPopover({ ...next, phase: "open" });
      return;
    }

    if (popover.product.slug === product.slug || pendingPopover.current?.product.slug === product.slug) {
      closeOrSwitchPopover(null);
      return;
    }

    closeOrSwitchPopover(next);
  };

  return (
    <>
      <LogoHeader homeHref="#top" />

      <main id="top">
        <section className="collection" id="collection" aria-label="AOFMOKA product collection">
          <div className="product-grid" aria-live="polite">
            {products.map((product) => (
              <button
                type="button"
                className="product-card"
                key={product.slug}
                aria-label={`Choose a size for ${product.name}`}
                aria-controls="size-popover"
                aria-expanded={popover?.product.slug === product.slug && popover.phase === "open"}
                onClick={(event) => toggleSizePopover(event, product)}
              >
                <div className="product-image">
                  <img src={`/products/${product.image}`} alt={`${product.name} AOFMOKA graphic shirt`} />
                </div>
                <div className="product-meta">
                  <h2>{product.name.toLowerCase()}</h2>
                </div>
              </button>
            ))}
          </div>
        </section>
      </main>

      {popover ? (
        <div
          id="size-popover"
          className={`size-popover size-popover-${popover.phase}`}
          role="dialog"
          aria-label={`${popover.product.name} sizes`}
          style={{ left: popover.left, top: popover.top }}
        >
          <div className="popover-label">
            <span className="popover-badge-line">
              <span className="popover-prefix">available at</span>
              <span className="amazon-lockup" role="img" aria-label="Amazon">
                <img className="amazon-word" src="/brand/amazon-word-white.svg" alt="" aria-hidden="true" />
                <img className="amazon-smile" src="/brand/amazon-smile-orange.svg" alt="" aria-hidden="true" />
              </span>
            </span>
          </div>
          <div className="popover-sizes">
            {productSizes.map((size) => (
              <a
                key={size}
                href={amazonLink(popover.product.sizes[size])}
                aria-label={`Buy ${popover.product.name} in size ${size} on Amazon`}
              >
                {size.toLowerCase()}
              </a>
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}
