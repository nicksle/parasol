import { createContext, useContext } from "react";

/* How a section asks for a menu.
 *
 * Context rather than props: the sheet is mounted by PageView, the button that
 * opens it is three components down inside a section, and SectionRenderer sits
 * in between dispatching on a union it should not have to know about. Threading
 * a callback through would mean every section type grows a prop it does not use.
 *
 * The default is a no-op rather than a throw. A section rendered outside a
 * PageView — in a test, or on a route that has no sheet — should still render;
 * its buttons simply do nothing, which is the same thing that happens before
 * the feed has told us the menu exists. */
export const MenuContext = createContext<(slug: string) => void>(() => {});

export const useOpenMenu = () => useContext(MenuContext);
