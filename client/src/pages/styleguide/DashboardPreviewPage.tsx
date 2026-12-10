import { Navigate, useParams } from 'react-router';
import { LayoutTemplate } from 'lucide-react';
import { ROLES, type Role } from '@noir/shared';
import { paths } from '@/app/paths';
import { Badge } from '@/components/ui/Badge';
import { ButtonLink } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SkeletonText } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/States';
import { DashboardLayout } from '@/layouts/dashboard/DashboardLayout';
import { useI18n } from '@/i18n';

const previewNames: Record<Role, string> = {
  customer: 'Preview · Client',
  barber: 'Preview · Barber',
  admin: 'Preview · Admin',
};

/**
 * Styleguide-only preview of the dashboard shell (navigation, header, mobile drawer, notifications sheet).
 * It shows no business data: the real dashboards are protected routes built in Phases 7–9.
 */
export default function DashboardPreviewPage() {
  const { role } = useParams();
  const { t } = useI18n();
  if (!ROLES.includes(role as Role)) return <Navigate to={paths.styleguide} replace />;
  const r = role as Role;

  return (
    <DashboardLayout role={r} basePath={paths.dashboardPreview(r)} userName={previewNames[r]}>
      <div className="flex flex-col gap-6">
        <Card className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-2">
            <Badge tone="info" className="self-start">
              Layout preview
            </Badge>
            <p className="text-muted">{t('construction.description')}</p>
          </div>
          <ButtonLink to={paths.styleguide} variant="secondary" size="sm">
            Styleguide
          </ButtonLink>
        </Card>
        <div className="grid gap-6 md:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Card key={i}>
              <SkeletonText lines={3} />
            </Card>
          ))}
        </div>
        <Card padding="none">
          <EmptyState icon={<LayoutTemplate />} />
        </Card>
      </div>
    </DashboardLayout>
  );
}
