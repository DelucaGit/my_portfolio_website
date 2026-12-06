import { notFound } from "next/navigation";
import IdeaPrototype from "@/components/ideas/IdeaPrototype";
import { getIdeaPrototypePage, getPrototypeAddresses } from "@/lib/ideas";
import { getIdeaPrototypeMetadata } from "@/lib/seo";

type PrototypePageProps = {
  params: Promise<{ slug: string }>;
};

/** Only the ideas that have a prototype get this page. */
export async function generateStaticParams() {
  return getPrototypeAddresses().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PrototypePageProps) {
  const { slug } = await params;
  const prototype = getIdeaPrototypePage(slug);
  if (!prototype) return {};
  return getIdeaPrototypeMetadata(prototype);
}

export default async function PrototypePage({ params }: PrototypePageProps) {
  const { slug } = await params;
  const prototype = getIdeaPrototypePage(slug);
  if (!prototype) notFound();

  return <IdeaPrototype prototype={prototype} />;
}
