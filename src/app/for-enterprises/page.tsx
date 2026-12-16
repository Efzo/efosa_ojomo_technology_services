import AudiencePage from "@/components/AudiencePage";
import { managedPageMetadata } from "@/lib/managed-pages";
export const dynamic = "force-dynamic";
export default function EnterprisesPage() { return <AudiencePage slug="for-enterprises" />; }
export async function generateMetadata() { return managedPageMetadata("for-enterprises"); }
