import { AdminModule } from "@/components/admin/AdminModule";
import PortfolioEditor from "@/components/admin/PortfolioEditor";
import { getPortfolioProjects } from "@/lib/portfolio-store";
import { getCaseStudies } from "@/lib/case-studies";

export const dynamic = "force-dynamic";

export default async function PortfolioAdminPage() {
  const [projects, studies] = await Promise.all([getPortfolioProjects(), getCaseStudies().catch(() => [])]);
  const sorted = projects.slice().sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
  return (
    <AdminModule
      title="Portfolio & Live Demos"
      description="Add, edit, reorder, and remove the projects on your public Portfolio page. Each one can have a live demo, a case study, or both."
      status={`${projects.filter((item) => item.isPublished).length} published`}
    >
      <PortfolioEditor projects={sorted} caseStudies={studies.map(({ slug, title }) => ({ slug, title }))} />
    </AdminModule>
  );
}
