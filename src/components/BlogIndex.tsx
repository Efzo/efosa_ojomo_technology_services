"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { BlogPost } from "@/data/blog";

export default function BlogIndex({ posts }: { posts: BlogPost[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const categories = ["All", ...Array.from(new Set(posts.map((post) => post.category)))];

  const filteredPosts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return posts.filter((post) => {
      const matchesCategory = category === "All" || post.category === category;
      const searchable = `${post.title} ${post.excerpt} ${post.tags.join(" ")}`.toLowerCase();
      return matchesCategory && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
  }, [category, posts, query]);

  if (!posts.length) return (
    <div className="empty-editorial">
      <h2 className="mb-4 text-2xl font-semibold">Practical technology insights are on the way.</h2>
      <p className="max-w-2xl text-slate-muted">Explore our services and case studies, or discuss how technology could support your business.</p>
      <div className="mt-6 flex flex-wrap items-center gap-4"><Link href="/docs-assistant" className="editorial-link">See the offer</Link><Link href="/book" className="btn-primary">Book a 20-minute call</Link></div>
    </div>
  );

  return (
    <>
      <div className="mb-8 grid gap-4 lg:grid-cols-[minmax(15rem,1fr)_minmax(0,2fr)] lg:items-center">
        <label className="sr-only" htmlFor="article-search">Search articles</label>
        <input
          id="article-search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search articles..."
          className="w-full rounded-xl border border-glass bg-white/5 px-4 py-3 text-white outline-none transition focus:border-electric"
        />
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              aria-pressed={category === item}
              className={`min-h-10 border-b-2 py-2 text-sm ${category === item ? "border-electric font-semibold text-electric" : "border-transparent text-slate-muted hover:border-glass"}`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {filteredPosts.length > 0 ? (
        <div className="editorial-list">
          {filteredPosts.map((post) => (
            <article key={post.slug} className="editorial-row editorial-split">
              <div>
              <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                <span className="text-electric">{post.category}</span>
                <span className="text-slate-muted">{post.readTime}</span>
              </div>
              <h2 className="text-2xl"><Link href={`/blog/${post.slug}`}>{post.title}</Link></h2>
              </div>
              <div>
                {post.featuredImage && <Image src={post.featuredImage} alt={post.options?.images.find((image) => image.url === post.featuredImage)?.alt || post.title} width={600} height={400} unoptimized className="mb-4 max-h-56 w-full rounded-sm object-cover" />}
                <p className="max-w-prose text-slate-muted">{post.excerpt}</p>
                <Link href={`/blog/${post.slug}`} aria-label={`Read article: ${post.title}`} className="editorial-link mt-3">Read article <span aria-hidden="true">↗</span></Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <p className="empty-editorial text-slate-muted">No articles match your search.</p>
      )}
    </>
  );
}
