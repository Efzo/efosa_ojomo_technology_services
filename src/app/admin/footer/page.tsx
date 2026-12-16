import Link from "next/link";
import { AdminModule } from "@/components/admin/AdminModule";
import FooterDescriptionEditor from "@/components/admin/FooterDescriptionEditor";
import FooterLinksEditor from "@/components/admin/FooterLinksEditor";
import { getFooterSettings, getSeoSettings, seoDefaults } from "@/lib/site-settings";

export const dynamic = "force-dynamic";

export default async function FooterAdminPage() {
  const [seo, footer] = await Promise.all([getSeoSettings(), getFooterSettings()]);
  return <AdminModule title="Footer" description="Edit everything in the website footer: the description under your name and where each footer link goes." status="Website footer">
    <div className="space-y-8">
      <FooterDescriptionEditor settings={seo} defaultDescription={seoDefaults.description} />
      <FooterLinksEditor settings={footer} />
      <div className="glass-panel space-y-3 p-6 text-sm text-slate-muted">
        <h2 className="text-lg font-semibold text-white">Updated automatically</h2>
        <p>The <span className="text-white">Services</span> column lists your published service pages. Change them in <Link href="/admin/services" className="text-electric underline">Service Pages</Link>.</p>
        <p>The <span className="text-white">Who I Work With</span> column links to the founder, business, and enterprise pages. Edit those pages in <Link href="/admin/pages/for-founders" className="text-electric underline">Founder Path</Link>, <Link href="/admin/pages/for-businesses" className="text-electric underline">Business Owner Path</Link>, and <Link href="/admin/pages/for-enterprises" className="text-electric underline">Enterprise Path</Link>.</p>
        <p>The links at the top of the website are separate. Change them in <Link href="/admin/navigation" className="text-electric underline">Menu Links</Link>.</p>
      </div>
    </div>
  </AdminModule>;
}
