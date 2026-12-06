import type { MetadataRoute } from "next";
import { site } from "@/data/site";
import { getIdeaPrototypePage, getIdeas, getPrototypeAddresses } from "@/lib/ideas";
import { getAllProjects } from "@/lib/projects";
import { getServiceSlugs } from "@/lib/services";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = site.url;

  const projectUrls = getAllProjects().map((project) => ({
    url: `${baseUrl}${project.caseHref}/`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

  const serviceUrls = getServiceSlugs().map((slug) => ({
    url: `${baseUrl}/services/${slug}/`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

  const ideaUrls = getIdeas().map((idea) => ({
    url: `${baseUrl}${idea.href}/`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  const prototypeUrls = getPrototypeAddresses().flatMap((slug) => {
    const prototype = getIdeaPrototypePage(slug);
    return prototype
      ? [
          {
            url: `${baseUrl}${prototype.href}/`,
            lastModified: new Date(),
            changeFrequency: "monthly" as const,
            priority: 0.5,
          },
        ]
      : [];
  });

  return [
    {
      url: `${baseUrl}/`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${baseUrl}/projects/`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    ...projectUrls,
    {
      url: `${baseUrl}/ideer/`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    ...ideaUrls,
    ...prototypeUrls,
    ...serviceUrls,
  ];
}
