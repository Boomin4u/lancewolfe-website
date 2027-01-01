import type { Metadata } from "next";

const siteTitle = "Lance Wolfe";
const siteDescription =
  "Lance Wolfe is a Florida-based event producer specializing in talent buying & marketing, with 11+ years across operations, staffing, and premium hospitality.";

type PageMetadataOptions = {
  title: string;
  description: string;
  path: string;
  robots?: Metadata["robots"];
  image?: string;
  imageAlt?: string;
};

export function buildPageMetadata({
  title,
  description,
  path,
  robots,
  image = "/og.png",
  imageAlt = "Lance Wolfe personal website preview",
}: PageMetadataOptions): Metadata {
  return {
    title,
    description,
    ...(robots && { robots }),
    alternates: {
      canonical: path,
    },
    openGraph: {
      title,
      description,
      url: path,
      siteName: siteTitle,
      type: "website",
      images: [
        {
          url: image,
          alt: imageAlt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export const siteMetadata = {
  title: siteTitle,
  description: siteDescription,
  canonical: "/",
  image: "/og.png",
} as const;
