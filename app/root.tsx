import {
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
  isRouteErrorResponse,
  useLocation,
} from "react-router";

import "./styles/app.css";
import { sunIsUp } from "./lib/light.js";

/* Runs before first paint, from the <head>, on purpose.
 *
 * The page is prerendered, so its content is on screen the moment the HTML
 * parses. If the decision to play the intro waited for React to hydrate, the
 * finished site would flash for a frame or two and then be covered by an
 * animation — worse than either option on its own. So the decision is made
 * here, in about ten lines, and React only finds out what was decided.
 *
 * `js` is what turns the reveal animations on: without JavaScript every
 * .reveal element must stay visible, because nothing will ever come along to
 * add .show.
 *
 * `data-light` is day or night over the restaurant (lib/light.js). It is chosen
 * here for the same reason: decided any later, a visitor at noon would get a
 * flash of the evening first.
 *
 * The timeout is a dead-man switch. If the bundle fails to load, the intro
 * never runs and the lock would otherwise leave the page permanently frozen
 * and blank. Six seconds later it unlocks itself. */
const BOOT = `(function(){try{
var r=document.documentElement;
r.classList.add('js');
var l=/[?&]light=(day|night)/.exec(location.search);
r.dataset.light=l?l[1]:(${sunIsUp.toString()})(Date.now())?'day':'night';
if(r.dataset.light==='day')document.querySelector('meta[name=theme-color]').content='#F0E9D8';
if(r.dataset.home==='true'&&!location.hash){
  r.classList.add('intro-armed','intro-locked');
  setTimeout(function(){r.classList.remove('intro-armed','intro-locked')},6000);
}
}catch(e){}})();`;

export function Layout({ children }: { children: React.ReactNode }) {
  /* Only the home page opens with the animation. Deciding it from the path
     rather than from the route module keeps the boot script above free of any
     knowledge of the basename. The router has already taken /parasol/ off
     by this point, so home is "/" on Pages too. */
  const { pathname } = useLocation();
  const isHome = pathname === "/";

  return (
    <html lang="en" suppressHydrationWarning data-home={isHome ? "true" : undefined}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#0C2620" />
        {/* An SVG favicon is the tab icon and part of what a search result
            looks like — cheap, and conspicuous by its absence. */}
        <link rel="icon" href={`${import.meta.env.BASE_URL}favicon.svg`} type="image/svg+xml" />
        <Meta />
        <Links />
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      </head>
      <body>
        {children}
        {/* Handles the three cases the pager would otherwise get wrong:
            scroll to top on a route change, scroll to the element on a hash
            link, and restore the old position on back. The pager's own hash
            sync uses replaceState, which does not fire a navigation, so the
            two do not fight. */}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

export function ErrorBoundary({ error }: { error: unknown }) {
  const title = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : "Something went wrong";
  const detail = isRouteErrorResponse(error)
    ? error.status === 404
      ? "That page is not on the menu."
      : error.data
    : "";

  return (
    <main className="error-page">
      <h1>{title}</h1>
      {detail ? <p>{String(detail)}</p> : null}
      <a href={import.meta.env.BASE_URL}>Back to the front</a>
    </main>
  );
}
