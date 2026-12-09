import { AdminModule } from "@/components/admin/AdminModule";
import PricingEditor from "@/components/admin/PricingEditor";
import { getPricingPlans } from "@/lib/site-settings";

export const dynamic = "force-dynamic";

export default async function PackagesAdminPage() {
  const plans = await getPricingPlans();
  return <AdminModule title="Engagements & Pricing" description="Manage the offers, prices, and display order on the public site." status={`${plans.length} offers`}><PricingEditor plans={plans} /></AdminModule>;
}
