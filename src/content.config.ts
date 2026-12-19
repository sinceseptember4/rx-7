import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { glob } from "astro/loaders";
export const collections = {
  blog: defineCollection({
    loader: glob({
      base: "./src/content/blog",
      pattern: "*/index.{md,mdx}",
      generateId: ({ entry }) => entry.split("/")[0],
    }),
    schema: ({ image }) =>
      z
        .object({
          title: z.string().min(1),
          description: z.string().min(1),
          publishedAt: z.coerce.date(),
          updatedAt: z.coerce.date().optional(),
          category: z.string(),
          tags: z.array(z.string()).default([]),
          draft: z.boolean().default(false),
          featured: z.boolean().default(false),
          thumbnail: image().optional(),
          thumbnailAlt: z.string(),
          excerpt: z.string().optional(),
          affiliateIds: z.array(z.string()).default([]),
        })
        .refine((d) => !d.updatedAt || d.updatedAt >= d.publishedAt),
  }),
};
