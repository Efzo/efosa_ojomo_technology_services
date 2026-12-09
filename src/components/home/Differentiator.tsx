import Link from "next/link";

export default function Differentiator({ content, profile }: {
  content: { title: string; text: string };
  profile: { name: string; role: string; principle: string };
}) {
  return (
    <section className="section-shell section-tint">
      <div className="section-inner editorial-split">
        <div>
          <h2 className="section-title">{content.title}</h2>
          <p className="section-intro">{content.text}</p>
          <Link href="/about" className="editorial-link mt-6">More about my approach <span aria-hidden="true">↗</span></Link>
        </div>
        <figure className="border-l-2 border-electric pl-5 sm:pl-8">
          <blockquote className="max-w-[36ch] text-xl leading-relaxed sm:text-2xl">{profile.principle}</blockquote>
          <figcaption className="mt-5 text-sm text-slate-muted"><span className="block font-semibold text-platinum">{profile.name}</span>{profile.role}</figcaption>
        </figure>
      </div>
    </section>
  );
}
