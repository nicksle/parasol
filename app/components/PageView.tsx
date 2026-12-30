import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Intro from "./Intro.jsx";
import PagerNav from "./PagerNav";
import SiteFooter from "./SiteFooter";
import SiteNav from "./SiteNav";
import VerticalPager from "./VerticalPager";
import MenuSheet from "./menu/MenuSheet";
import { MenuContext } from "./menu/MenuContext";
import { useActivePanel, useReveal, useSmoothAfterLoad } from "~/hooks/usePager";
import { useMenuRoute } from "~/hooks/useMenuRoute";
import { useMenuFeed } from "~/content/feed";
import type { Page } from "~/content/types";

/* One route, one pager, one menu sheet.
 *
 * The intro handoff follows the three rules in docs/vertical-pager-skeleton.md:
 * scroll is locked while it runs, the position is reset explicitly before the
 * lock lifts, and a deep link skips it entirely. The arming decision is made by
 * the boot script in root.tsx, before first paint — if it were made here, the
 * prerendered page would flash into view for a frame before the intro covered
 * it. */
export default function PageView({ page }: { page: Page }) {
  const ids = useMemo(() => page.sections.map((s) => s.id), [page]);
  const [intro, setIntro] = useState<"none" | "play" | "settled">("none");
  const [introDone, setIntroDone] = useState(false);
  const siteRef = useRef<HTMLDivElement>(null);

  useSmoothAfterLoad();

  /* The feed is fetched on mount, not on open. By the time anyone has read the
     three doorways and clicked one, it has landed — and if it has not, the
     bundled seed is already on screen rather than a spinner. */
  const feed = useMenuFeed();
  const route = useMenuRoute(feed.order);

  useEffect(() => {
    const root = document.documentElement;
    if (page.intro && root.classList.contains("intro-armed")) {
      /* `intro-played` is never removed. The intro stays mounted behind the
         site after the handoff, and its final frame IS the wordmark on screen
         — so the hero's own copy of the wordmark has to stay hidden for the
         rest of the visit, not just while the animation runs. */
      root.classList.add("intro-played");
      setIntro("play");
      return;
    }
    /* Deep link, reload onto a hash, or a page with no intro: unlock at once
       so a stray class can never leave the document unscrollable. */
    root.classList.remove("intro-armed", "intro-locked");
    /* The animation is skipped, not the hero: its photograph and wordmark are
       the intro's last frame, so mount that frame for when they scroll up. */
    if (page.intro) {
      root.classList.add("intro-played");
      setIntro("settled");
    }
  }, [page.intro]);

  const finish = useCallback(() => {
    /* Order matters. Browsers restore scroll on reload, and restoring into a
       mandatory-snap container that just became scrollable lands somewhere
       arbitrary — so put the page back at the top while it is still locked,
       then lift the lock. */
    window.scrollTo(0, 0);
    document.documentElement.classList.remove("intro-locked", "intro-armed");
    setIntroDone(true);
  }, []);

  const ready = intro !== "play" || introDone;
  const active = useActivePanel(ids, ready && !route.isOpen);
  useReveal(ready);

  /* The sheet covers the site completely, so the site must stop being
     REACHABLE underneath it, not merely invisible. `inert` takes it out of the
     tab order and the accessibility tree in one attribute.
     No scroll lock, deliberately: locking sets overflow:hidden on <html>,
     which throws the scroll position away, so closing the menu dropped you at
     the top of the site instead of at the panel you left. The sheet is fixed
     and covers the viewport and .sheet-scroll contains its overscroll, so
     nothing chains through to the page underneath anyway. */
  useEffect(() => {
    const el = siteRef.current;
    if (el) el.inert = route.isOpen;
  }, [route.isOpen]);

  const firstId = ids[0];
  const heroLeading = page.sections[0]?.kind === "hero";

  /* The ivy starts the first time the hero is in view and then stays, rather
     than following `active`: that flips halfway through the scroll, when the
     wordmark is still on screen, and the leaves would vanish off it. (`ready`
     is still needed where it is used: the ivy measures the wordmark, which is
     a quarter of its size until the intro has finished growing it.) */
  const [metHero, setMetHero] = useState(false);
  useEffect(() => {
    if (ready && heroLeading && active === firstId) setMetHero(true);
  }, [ready, heroLeading, active, firstId]);

  return (
    <>
      {/* Stays mounted after onDone: act two ends with the wordmark filling the
          screen, and unmounting would make the type vanish mid-frame. It drops
          behind the site instead and the site fades in over it. */}
      {intro !== "none" ? (
        <Intro
          onDone={finish}
          settled={intro === "settled"}
          className={ready ? "intro--behind" : ""}
          ivy={ready && metHero && !route.isOpen}
        />
      ) : null}

      <MenuContext.Provider value={route.open}>
        <div className={`site${ready ? " site--in" : ""}`} ref={siteRef}>
          <a className="skip" href="#content">
            Skip to content
          </a>
          <SiteNav
            sections={page.sections}
            active={active}
            hidden={heroLeading && active === firstId}
          />
          <PagerNav sections={page.sections} active={active} />
          <VerticalPager sections={page.sections} />
          <SiteFooter feed={feed} ivy={ready} />
        </div>
      </MenuContext.Provider>

      {/* Sibling of .site, not a child — so .site can go inert beneath it and
          the Join us panel keeps its scroll position for the close. */}
      <MenuSheet feed={feed} route={route} />
    </>
  );
}
