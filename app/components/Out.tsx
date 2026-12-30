import type { AnchorHTMLAttributes } from "react";

/* A link that knows whether it leaves the site. The ones that do open beside
 * it, so booking a table does not cost you the page you were reading. */
export default function Out(props: AnchorHTMLAttributes<HTMLAnchorElement>) {
  const away = props.href?.startsWith("http");
  return <a {...props} {...(away ? { target: "_blank", rel: "noopener" } : {})} />;
}
