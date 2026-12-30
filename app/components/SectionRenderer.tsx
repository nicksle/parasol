import type { Section } from "~/content/types";
import HeroSection from "./sections/HeroSection";
import DoorwaysSection from "./sections/DoorwaysSection";
import MosaicSection from "./sections/MosaicSection";
import ProseSection from "./sections/ProseSection";
import DrinksSection from "./sections/DrinksSection";
import FactsSection from "./sections/FactsSection";
import ContactSection from "./sections/ContactSection";
import ReserveSection from "./sections/ReserveSection";
import FeatureSection from "./sections/FeatureSection";

/* Section type -> component. The `never` branch is the point: add a variant to
 * the union in content/types.ts without adding a case here and this stops
 * compiling, rather than rendering a blank panel on the live site. */
export default function SectionRenderer({
  section,
  isFirst,
}: {
  section: Section;
  isFirst: boolean;
}) {
  switch (section.kind) {
    case "hero":
      return <HeroSection section={section} isFirst={isFirst} />;
    case "doorways":
      return <DoorwaysSection section={section} isFirst={isFirst} />;
    case "mosaic":
      return <MosaicSection section={section} isFirst={isFirst} />;
    case "prose":
      return <ProseSection section={section} isFirst={isFirst} />;
    case "drinks":
      return <DrinksSection section={section} isFirst={isFirst} />;
    case "facts":
      return <FactsSection section={section} isFirst={isFirst} />;
    case "contact":
      return <ContactSection section={section} isFirst={isFirst} />;
    case "reserve":
      return <ReserveSection section={section} isFirst={isFirst} />;
    case "feature":
      return <FeatureSection section={section} isFirst={isFirst} />;
    default: {
      const unhandled: never = section;
      throw new Error(`Unhandled section: ${JSON.stringify(unhandled)}`);
    }
  }
}
