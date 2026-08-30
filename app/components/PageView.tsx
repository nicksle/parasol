import { useCallback, useEffect, useMemo, useState } from "react";
import Intro from "./Intro.jsx";
import PagerNav from "./PagerNav";
import SiteNav from "./SiteNav";
import VerticalPager from "./VerticalPager";
import { useActivePanel, useReveal, useSmoothAfterLoad } from "~/hooks/usePager";
import type { Page } from "~/content/types";

/* One route, one pager.
 *
 * The intro handoff follows the three rules in docs/vertical-pager-skeleton.md:
 * scroll is locked while it runs, the position is reset explicitly before the
 * lock lifts, and a deep link skips it entirely. The arming decision is made
 * by the boot script in root.tsx, before first paint — if it were made here,
 * the prerendered page would flash into view for a frame before the intro
 * covered it. */
export default function PageView({ page }: { page: Page }) {
  const ids = useMemo(() => page.sections.map((s) => s.id), [page]);
  const [playIntro, setPlayIntro] = useState(false);
  const [introDone, setIntroDone] = useState(false);

  useSmoothAfterLoad();

  useEffect(() => {
    const root = document.documentElement;
    if (page.intro && root.classList.contains("intro-armed")) {
      /* `intro-played` is never removed. The intro stays mounted behind the
         site after the handoff, and its final frame IS the wordmark on screen
         — so the hero's own copy of the wordmark has to stay hidden for the
         rest of the visit, not just while the animation runs. */
      root.classList.add("intro-played");
      setPlayIntro(true);
      return;
    }
    /* Deep link, reload onto a hash, or a page with no intro: unlock at once
       so a stray class can never leave the document unscrollable. */
    root.classList.remove("intro-armed", "intro-locked");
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

  const ready = !playIntro || introDone;
  const active = useActivePanel(ids, ready);
  useReveal(ready);

  const firstId = ids[0];
  const heroLeading = page.sections[0]?.kind === "hero";

  return (
    <>
      {/* Stays mounted after onDone: act two ends with the wordmark filling the
          screen, and unmounting would make the type vanish mid-frame. It drops
          behind the site instead and the site fades in over it. */}
      {playIntro ? (
        <Intro onDone={finish} className={introDone ? "intro--behind" : ""} />
      ) : null}

      <div className={`site${ready ? " site--in" : ""}`}>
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
      </div>
    </>
  );
}
