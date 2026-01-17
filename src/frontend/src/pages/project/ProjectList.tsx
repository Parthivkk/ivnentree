import { t } from '@lingui/core/macro';
import { Stack } from '@mantine/core';

import { ProjectTable } from '../../tables/project/ProjectTable';

export default function ProjectList() {
  return (
    <Stack>
      <ProjectTable />
    </Stack>
  );
}

