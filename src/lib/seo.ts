import type { Metadata } from "next";
import { site } from "@/data/site";
import type {
  IdeaForward,
  IdeaPage,
  IdeaPrototypePage,
} from "@/lib/ideas";
import type { CasePage } from "@/lib/projects";
import type { Service } from "@/data/services";

const siteUrl = new URL(site.url);

export function getDefaultMetadata(): Metadata {
  const title = `${site.name} | ${site.title}`;

  return {
    metadataBase: siteUrl,
    title: {
      default: title,
      template: `%s | ${site.name}`,
    },
    description: site.description,
    openGraph: {
      title,
      description: site.description,
      url: site.url,
      siteName: site.name,
      locale: "sv_SE",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: site.description,
    },
    alternates: {
      canonical: "/",
    },
  };
}

export function getProjectsIndexMetadata(): Metadata {
  const title = "Projekt";
  const description =
    "Alla projekt, webbappar, hemsidor och system som Marcel Deluca har byggt.";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: "/projects",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
    alternates: {
      canonical: "/projects",
    },
  };
}

/** The metadata of a project's case page. */
export function getProjectMetadata(casePage: CasePage): Metadata {
  const { title, description } = casePage.seo;
  // The case address and the share picture (versioned like every other
  // picture) come from the project's view, like everywhere else on the site.
  const { caseHref, image } = casePage.project;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: caseHref,
      type: "article",
      ...(image && { images: [{ url: image.src, alt: image.alt }] }),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      ...(image && { images: [image.src] }),
    },
    alternates: {
      canonical: caseHref,
    },
  };
}

export function getIdeasIndexMetadata(): Metadata {
  const { heading: title, seoDescription: description } = site.ideasPage;

  return {
    title,
    description,
    openGraph: { title, description, url: "/ideer", type: "website" },
    twitter: { card: "summary", title, description },
    alternates: { canonical: "/ideer" },
  };
}

export function getIdeaMetadata(idea: IdeaPage): Metadata {
  const { name: title, sentence: description, href } = idea;

  return {
    title,
    description,
    openGraph: { title, description, url: href, type: "article" },
    twitter: { card: "summary", title, description },
    alternates: { canonical: href },
  };
}

export function getIdeaPrototypeMetadata(
  prototype: IdeaPrototypePage,
): Metadata {
  const title = `${site.ideaPrototypePage.eyebrow}: ${prototype.name}`;
  const { text: description, href } = prototype;

  return {
    title,
    description,
    openGraph: { title, description, url: href, type: "website" },
    twitter: { card: "summary", title, description },
    alternates: { canonical: href },
  };
}

export function getIdeaForwardMetadata(to: IdeaForward): Metadata {
  return {
    title: to.name,
    robots: { index: false, follow: true },
    alternates: { canonical: to.href },
  };
}

export function getServiceMetadata(service: Service): Metadata {
  const title = service.detail.seo.title ?? service.title;
  const description = service.detail.seo.description;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: `/services/${service.slug}`,
      type: "article",
      images: [{ url: service.image, alt: service.imageAlt }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [service.image],
    },
    alternates: {
      canonical: `/services/${service.slug}`,
    },
  };
}
