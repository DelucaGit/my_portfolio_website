import { notFound } from "next/navigation";
import IdeaArticle from "@/components/ideas/IdeaArticle";
import { getIdeaPage, getIdeas } from "@/lib/ideas";
import { getIdeaMetadata } from "@/lib/seo";

type IdeaPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  return getIdeas().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: IdeaPageProps) {
  const { slug } = await params;
  const idea = getIdeaPage(slug);
  if (!idea) return {};
  return getIdeaMetadata(idea);
}

export default async function IdeaPage({ params }: IdeaPageProps) {
  const { slug } = await params;
  const idea = getIdeaPage(slug);
  if (!idea) notFound();

  return <IdeaArticle idea={idea} />;
}
