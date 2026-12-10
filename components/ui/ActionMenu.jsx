"use client";
import React, { useEffect, useState } from "react";
import { LayoutGroup, motion } from "motion/react";
import { MovingHoverSurface, useMovingHoverTarget } from "../motion/PremiumMotion.jsx";
import { createPortal } from "react-dom";
import { Ellipsis } from "lucide-react";
import { useStudioMotion } from "../motion/StudioMotionPolicy.jsx";
import useAnchoredPopover from "../../hooks/useAnchoredPopover.js";
import "../../styles/shared-controls.css";
export default function ActionMenu({
  label,
  menuLabel = label,
  items,
  trigger,
  header,
  className = "",
  triggerClassName = "btn btn-ghost btn-square btn-sm",
  resetKey,
  minWidth = 180,
  semanticMenu = false,
}) {
  const { id, open, show, close, triggerRef, popupRef, placement, theme, portalHost } =
    useAnchoredPopover({ align: "end", minWidth, maxHeight: 320 });
  const policy = useStudioMotion();
  const [highlight, setHighlight] = useState(null);
  const hoverTarget = useMovingHoverTarget(
    popupRef,
    JSON.stringify([open, Boolean(placement), highlight, items.map((item) => item.label)]),
  );
  useEffect(() => {
    if (!open) setHighlight(null);
  }, [open]);
  useEffect(() => {
    close();
  }, [resetKey, close]);
  useEffect(() => {
    if (open && placement)
      popupRef.current
        ?.querySelector("[data-menu-action]:not(:disabled)")
        ?.focus({ preventScroll: true });
  }, [open, Boolean(placement)]);
  function keyboard(e) {
    const nodes = Array.from(
      popupRef.current?.querySelectorAll("[data-menu-action]:not(:disabled)") || [],
    );
    const index = nodes.indexOf(document.activeElement);
    if (e.key === "Tab") {
      close(true);
      return;
    }
    if (!nodes.length || !["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    nodes[
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? nodes.length - 1
          : (index + (e.key === "ArrowDown" ? 1 : -1) + nodes.length) % nodes.length
    ]?.focus({ preventScroll: true });
  }
  return (
    <div className={"muni-action-menu " + className}>
      <button
        type="button"
        id={id}
        ref={triggerRef}
        aria-label={label}
        aria-haspopup={semanticMenu ? "menu" : undefined}
        aria-expanded={open}
        aria-controls={open ? id + "-menu" : undefined}
        className={triggerClassName}
        onClick={() => (open ? close(true) : show())}
        onKeyDown={(e) => {
          if (["ArrowDown", "ArrowUp"].includes(e.key)) {
            e.preventDefault();
            show();
          }
        }}
      >
        {trigger ? trigger(open) : <Ellipsis size={17} />}
      </button>
      {open &&
        placement &&
        createPortal(
          <LayoutGroup id={id + "-menu-motion"}>
            <motion.div
              layoutRoot
              layoutScroll
              ref={popupRef}
              id={id + "-menu"}
              role={semanticMenu ? "menu" : "group"}
              aria-label={menuLabel}
              data-theme={theme}
              data-muni-popover-owner={id}
              data-studio-motion={policy.disabled ? "off" : "on"}
              className="muni-popover muni-action-list"
              style={{ ...placement, ...policy.css }}
              onPointerLeave={() => setHighlight(null)}
              onKeyDown={keyboard}
              onBlur={(e) => {
                if (
                  e.relatedTarget &&
                  !popupRef.current?.contains(e.relatedTarget) &&
                  e.relatedTarget !== triggerRef.current
                )
                  close();
              }}
            >
              {header}
              {items.map((item) => {
                const Icon = item.icon,
                  content = (
                    <>
                      <span className="muni-option-content">
                        {Icon && <Icon size={15} aria-hidden="true" />}
                        <span>{item.label}</span>
                      </span>
                    </>
                  );
                const props = {
                  role: semanticMenu ? "menuitem" : undefined,
                  "data-menu-action": "",
                  "data-motion-hover": highlight === item.label && !item.disabled,
                  "aria-label": item.ariaLabel || item.label,
                  className: "muni-popover-option" + (item.danger ? " is-danger" : ""),
                  onPointerEnter: (e) => {
                    if (e.pointerType !== "touch" && !item.disabled) setHighlight(item.label);
                  },
                  onFocus: () => {
                    if (!item.disabled) setHighlight(item.label);
                  },
                };
                return item.href ? (
                  <a
                    key={item.label}
                    {...props}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => close(true)}
                  >
                    {content}
                  </a>
                ) : (
                  <button
                    key={item.label}
                    type="button"
                    {...props}
                    disabled={item.disabled}
                    onClick={() => {
                      close(true);
                      item.onClick?.();
                    }}
                  >
                    {content}
                  </button>
                );
              })}
              <MovingHoverSurface target={hoverTarget} className="muni-dropdown-moving-hover" />
            </motion.div>
          </LayoutGroup>,
          portalHost,
        )}
    </div>
  );
}
