import { notFound } from "next/navigation";
import IdeaArticle from "@/components/ideas/IdeaArticle";
import IdeaForward from "@/components/ideas/IdeaForward";
import { getIdeaAddresses, getIdeaForward, getIdeaPage } from "@/lib/ideas";
import { getIdeaForwardMetadata, getIdeaMetadata } from "@/lib/seo";

type IdeaPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  return getIdeaAddresses().map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: IdeaPageProps) {
  const { slug } = await params;
  const forward = getIdeaForward(slug);
  if (forward) return getIdeaForwardMetadata(forward);
  const idea = getIdeaPage(slug);
  if (!idea) return {};
  return getIdeaMetadata(idea);
}

export default async function IdeaPage({ params }: IdeaPageProps) {
  const { slug } = await params;
  const forward = getIdeaForward(slug);
  if (forward) return <IdeaForward to={forward} />;
  const idea = getIdeaPage(slug);
  if (!idea) notFound();

  return <IdeaArticle idea={idea} />;
}
