import { getManagedPageContent, managedPageMetadata } from "@/lib/managed-pages";
import PagePreviewBanner from "@/components/admin/PagePreviewBanner";
import ManagedPageCTA from "@/components/ManagedPageCTA";

export default async function ProcessPage() {
  const content = await getManagedPageContent("process");
  return (
    <main>
      <PagePreviewBanner slug="process" />
      <div className="section-inner">
        <div className="editorial-split">
          <header className="page-intro">
            <h1>{content.title}</h1>
            <p className="section-intro">{content.description}</p>
          </header>
          <ol className="editorial-list">
            {content.steps.map((item) => (
              <li key={item.step} className="editorial-row grid-cols-[3rem_minmax(0,1fr)]">
                <span className="text-sm font-semibold tabular-nums text-electric">{item.step}</span>
                <div>
                  <h2 className="text-xl">{item.title}</h2>
                  <p className="mt-2 max-w-prose text-slate-muted">{item.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <ManagedPageCTA content={content.cta} />
      </div>
    </main>
  );
}

export async function generateMetadata() { return managedPageMetadata("process"); }
