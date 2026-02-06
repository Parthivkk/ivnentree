import { t } from '@lingui/core/macro';
import { Stack } from '@mantine/core';
import { PageDetail } from '../../components/nav/PageDetail';
import PermissionDenied from '../../components/errors/PermissionDenied';
import { useUserState } from '../../states/UserState';
import { UserRoles } from '@lib/enums/Roles';
import BuildImpactReport from '../../tables/purchasing/BuildImpactTable';

export default function BuildImpactIndex() {
  const user = useUserState();

  if (!user.isLoggedIn() || !user.hasViewRole(UserRoles.purchase_order)) {
    return <PermissionDenied />;
  }

  return (
    <Stack>
      <PageDetail title={t`Build Impact Report`} />
      <BuildImpactReport />
    </Stack>
  );
}
