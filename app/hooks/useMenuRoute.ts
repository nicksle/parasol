import { useCallback, useEffect, useRef, useState } from "react";

/* Hash routing for the menu sheet: #menu/brunch, #menu/happy-hour, #menu/dinner.
 *
 * WHY THE PREFIX. The pager already owns the bare hash — useActivePanel writes
 * #join-us and #about as you scroll — so a menu at #brunch would be overwritten
 * by the next panel to cross the viewport. `menu/` is a namespace, and it reads
 * correctly in a link somebody texts: parasol/#menu/dinner.
 *
 * WHY RAW history, NOT useNavigate. A router navigation makes a new location
 * key, and <ScrollRestoration> then has an opinion about where the page should
 * be — under a sheet that deliberately does not lock scrolling, that opinion
 * lands you at the top of the site when you close the menu. pushState and
 * replaceState do not fire popstate, so the router never sees the open or the
 * swap and has no opinion to have. Only close() goes back through history, and
 * the scroll position is restored explicitly below to make that final.
 *
 * THE RULE THAT MAKES IT FEEL RIGHT:
 *
 *   opening from the page   -> pushState    (Back closes the menu, as expected)
 *   swapping between menus  -> replaceState
 *
 * Push on every swap and a customer who reads all three menus needs three Back
 * presses to escape. That is the whole difference between a menu that feels
 * fluid and one that traps you, and it is one word of code.
 *
 * Closing has two cases. If we pushed the entry ourselves, history.back()
 * unwinds it cleanly. If the visitor arrived on #menu/dinner directly — from a
 * text message, a QR code, Instagram — there is nothing of ours to unwind and
 * back() would take them off the site, so the hash is stripped instead. */

const PREFIX = "menu/";

/* Shape, not membership. The hash is parsed the instant the page mounts, but
   the list of real menus does not exist until the feed answers — so validating
   against the feed here would read a deep link as "no menu", let the pager
   overwrite the hash, and lose it before the answer arrived. A slug that turns
   out not to exist is cleaned up below instead. */
const SLUG = /^[a-z0-9][a-z0-9-]{0,39}$/;

function read(): string | null {
  const hash = decodeURIComponent(window.location.hash.replace(/^#/, ""));
  if (!hash.startsWith(PREFIX)) return null;
  const slug = hash.slice(PREFIX.length);
  return SLUG.test(slug) ? slug : null;
}

export type MenuRoute = {
  key: string | null;
  isOpen: boolean;
  open: (slug: string) => void;
  swap: (slug: string) => void;
  close: () => void;
};

export function useMenuRoute(valid: string[]): MenuRoute {
  const [key, setKey] = useState<string | null>(null);
  const pushedByUs = useRef(false);
  const returnFocus = useRef<Element | null>(null);
  const returnScroll = useRef(0);

  /* `valid` is the feed's menu list, so it starts empty and is replaced once
     the fetch answers. Depend on its CONTENTS, not its identity — a new array
     every render would re-run the effect forever. */
  const validKey = valid.join(",");
  const validRef = useRef(valid);
  validRef.current = valid;

  useEffect(() => {
    const onHash = () => {
      const next = read();
      setKey(next);
      if (!next) pushedByUs.current = false;
    };
    window.addEventListener("hashchange", onHash);
    onHash();
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  /* A deep link to a menu that is not in the feed — a slug that was renamed, a
     typo, a link from before Mise stopped publishing something. Once the feed
     has actually answered, take the hash off rather than sitting behind an
     empty sheet with no way back. */
  useEffect(() => {
    if (!key || valid.length === 0 || valid.includes(key)) return;
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    pushedByUs.current = false;
    setKey(null);
  }, [key, validKey]);

  const open = useCallback((slug: string) => {
    if (!validRef.current.includes(slug)) return;
    returnFocus.current = document.activeElement;
    returnScroll.current = window.scrollY;
    if (read() === null) {
      window.history.pushState(null, "", `#${PREFIX}${slug}`);
      pushedByUs.current = true;
    } else {
      window.history.replaceState(null, "", `#${PREFIX}${slug}`);
    }
    setKey(slug);
  }, []);

  const swap = useCallback((slug: string) => {
    if (!validRef.current.includes(slug)) return;
    window.history.replaceState(null, "", `#${PREFIX}${slug}`);
    setKey(slug);
  }, []);

  const close = useCallback(() => {
    const unwind = pushedByUs.current;
    pushedByUs.current = false;

    if (unwind) {
      window.history.back(); // the hashchange listener clears `key`
    } else {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      setKey(null);
    }

    /* Put the page back exactly where it was. The sheet never locked scrolling
       — see PageView — so the only thing that can have moved the document is
       the router reacting to the popstate above, and this outlasts it. */
    const y = returnScroll.current;
    const el = returnFocus.current;
    returnFocus.current = null;
    requestAnimationFrame(() => {
      window.scrollTo(0, y);
      if (el instanceof HTMLElement) el.focus({ preventScroll: true });
    });
  }, []);

  return { key, isOpen: key !== null, open, swap, close };
}
