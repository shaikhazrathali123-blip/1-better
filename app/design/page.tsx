import { notFound } from "next/navigation";
import { DesignShowcase } from "./DesignShowcase";

export const metadata = { title: "Design system" };

/** Dev-only living style guide. */
export default function DesignPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <DesignShowcase />;
}
