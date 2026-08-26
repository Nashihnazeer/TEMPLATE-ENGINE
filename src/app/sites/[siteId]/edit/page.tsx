import { TemplateDashboard } from "@/components/template-dashboard";

export default function EditLandingPage({ params }: { params: { siteId: string } }) { return <TemplateDashboard siteId={params.siteId} />; }
