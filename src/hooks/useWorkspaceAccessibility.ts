"use client";
import { useEffect, useRef } from "react";

/** One active dialog: contain focus, prevent background interaction, restore origin. */
export function useDialogFocus(open: boolean | string) {
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]');
    if (!dialog) return;
    const shell = document.querySelector<HTMLElement>(".main-shell");
    const sidebar = document.querySelector<HTMLElement>(".sidebar");
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (shell) shell.inert = true;
    if (sidebar) sidebar.inert = true;
    const focusable = () =>
      Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex="0"]',
        ),
      ).filter((el) => el.getClientRects().length > 0);
    (
      dialog.querySelector<HTMLElement>("[data-autofocus]") ??
      focusable()[0] ??
      dialog
    ).focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const items = focusable(),
        first = items[0],
        last = items[items.length - 1];
      if (!first) {
        event.preventDefault();
        return;
      }
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          !dialog.contains(document.activeElement))
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last ||
          !dialog.contains(document.activeElement))
      ) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = oldOverflow;
      if (shell) shell.inert = false;
      if (sidebar) sidebar.inert = false;
      if (previous?.isConnected) previous.focus();
    };
  }, [open]);
}

export function useViewFocus(view: string) {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const main = document.getElementById("main");
    main?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [view]);
}

/** Keep keyboard users in the expanded studio, unless a dialog takes priority. */
export function useFullscreenFocus(full: boolean, suspended: boolean) {
  useEffect(() => {
    if (!full || suspended) return;
    const studio = document.querySelector<HTMLElement>(".studio.fullscreen");
    if (!studio) return;
    const outside = Array.from(
      document.querySelectorAll<HTMLElement>(".sidebar, .topbar, .app-footer"),
    );
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    outside.forEach((el) => {
      el.inert = true;
    });
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const items = Array.from(
        studio.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex="0"]',
        ),
      ).filter((el) => el.getClientRects().length > 0);
      const first = items[0],
        last = items[items.length - 1];
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          !studio.contains(document.activeElement))
      ) {
        event.preventDefault();
        last?.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last ||
          !studio.contains(document.activeElement))
      ) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      outside.forEach((el) => {
        el.inert = false;
      });
      document.body.style.overflow = oldOverflow;
    };
  }, [full, suspended]);
}
