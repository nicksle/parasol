import { useLoaderData } from "react-router";
import PageView from "~/components/PageView";
import { getPage } from "~/content/source";
import type { Page } from "~/content/types";
import { pageMeta } from "~/meta";

export async function loader() {
  return getPage("/happy-hour");
}

/* React Router 8 names this `loaderData`; it was `data` in v7. Getting it
   wrong fails quietly — every page still builds, and every page gets the
   fallback title. Check a built <title> after touching this. */
export function meta({ loaderData }: { loaderData: Page | undefined }) {
  return pageMeta(loaderData);
}

export default function HappyHour() {
  return <PageView page={useLoaderData() as Page} />;
}
