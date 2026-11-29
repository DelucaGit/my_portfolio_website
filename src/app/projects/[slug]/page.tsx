import { notFound } from "next/navigation";
import { ProjectCaseStudy } from "@/components/projects/ProjectCaseStudy";
import { getAllProjects, getCasePage } from "@/lib/projects";
import { getProjectMetadata } from "@/lib/seo";

type ProjectPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  return getAllProjects().map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: ProjectPageProps) {
  const { slug } = await params;
  const casePage = getCasePage(slug);
  if (!casePage) return {};
  return getProjectMetadata(casePage);
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const casePage = getCasePage(slug);
  if (!casePage) notFound();

  return <ProjectCaseStudy casePage={casePage} />;
}
