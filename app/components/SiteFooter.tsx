import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Feed } from "~/content/feed";
import { ADDRESS, EMAIL, LINKS } from "~/content/visit";
import { useOpenMenu } from "./menu/MenuContext";
import Out from "./Out";

/* The hero again, at the other end: the same green, the same name, and the
 * same ivy. Here it does not wait to be touched. A couple of letters grow it as
 * the footer arrives and keep it; the rest answer the pointer, as they do
 * up there. */
const KEEP = [0, 4];

export default function SiteFooter({ feed, ivy }: { feed: Feed; ivy: boolean }) {
  const openMenu = useOpenMenu();
  const root = useRef<HTMLElement>(null);
  const word = useRef<SVGTextElement>(null);
  const back = useRef<HTMLCanvasElement>(null);
  const front = useRef<HTMLCanvasElement>(null);

  /* Didot is not on every machine and its stand-ins are not as wide, so the
     box is cut to the word rather than the word stretched to the box. */
  const [wide, setWide] = useState(489);
  useLayoutEffect(() => setWide(word.current!.getComputedTextLength()), []);

  /* Fetched and grown when the footer is reached, never before. */
  const [met, setMet] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => e!.isIntersecting && setMet(true), { threshold: 0.5 });
    io.observe(root.current!);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!met || !ivy) return;
    let stop: (() => void) | undefined;
    let gone = false;
    import("~/lib/ivy.js")
      .then(({ createIvy }) => {
        if (gone) return;
        stop = createIvy({
          word: word.current,
          back: back.current,
          front: front.current,
          zone: ".footer",
          keep: KEEP,
        });
      })
      .catch(() => {});
    return () => {
      gone = true;
      stop?.();
    };
  }, [met, ivy, wide]);

  return (
    <footer className="footer" ref={root}>
      <div className="footer-top">
        <p className="footer-line">Everyone’s welcome under the Parasol.</p>
        <nav className="footer-links" aria-label="Footer">
          <ul>
            {feed.order.map((slug) => (
              <li key={slug}>
                <button type="button" onClick={() => openMenu(slug)}>{feed.menus[slug]?.name}</button>
              </li>
            ))}
          </ul>
          <ul>
            <li><Out href={LINKS.reserve}>Reservations</Out></li>
            <li><Out href={LINKS.parties}>Private parties</Out></li>
            <li><Out href={LINKS.gifts}>Gift cards</Out></li>
          </ul>
          <ul>
            <li><Out href={LINKS.instagram}>Instagram</Out></li>
            <li><Out href={`mailto:${EMAIL}`}>Email</Out></li>
            <li><Out href={LINKS.directions}>Directions</Out></li>
          </ul>
        </nav>
      </div>

      <div className="footer-word" aria-hidden="true">
        <canvas ref={back} className="ivy ivy--back" />
        <svg className="intro-stage" viewBox={`0 0 ${wide.toFixed(1)} 76`}>
          <text ref={word} className="intro-word" x="0" y="73" fontSize="100">PARASOL</text>
        </svg>
        <canvas ref={front} className="ivy ivy--front" />
      </div>

      <div className="footer-end">
        {/* built one year, read the next */}
        <span suppressHydrationWarning>© {new Date().getFullYear()} Parasol at Café Flore</span>
        <span>{ADDRESS.join(", ")}</span>
        <a href="#hero">Back to top</a>
      </div>
    </footer>
  );
}
