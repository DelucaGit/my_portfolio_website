import type { Metadata } from "next";
import IdeasList from "@/components/ideas/IdeasList";
import { getIdeasIndexMetadata } from "@/lib/seo";

export const metadata: Metadata = getIdeasIndexMetadata();

export default function IdeasPage() {
  return <IdeasList />;
}
