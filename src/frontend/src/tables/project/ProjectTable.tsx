import { t } from '@lingui/core/macro';
import { Anchor } from '@mantine/core';
import { Link } from 'react-router-dom';
import { useCallback, useMemo, useState } from 'react';

import { InvenTreeTable } from '../InvenTreeTable';
import { useTable } from '../../hooks/UseTable';
import { apiUrl } from '@lib/functions/Api';
import { ApiEndpoints } from '@lib/enums/ApiEndpoints';
import { ModelType } from '@lib/enums/ModelType';
import { UserRoles } from '@lib/enums/Roles';

import { AddItemButton } from '../../components/buttons/AddItemButton';
import {
  useCreateApiFormModal,
  useEditApiFormModal,
  useDeleteApiFormModal
} from '../../hooks/UseForm';

import { useUserState } from '../../states/UserState';
import { RowAction, RowEditAction, RowDeleteAction } from '../RowActions';
import { ActionDropdown } from '../../components/items/ActionDropdown';
import { InvenTreeIcon } from '../../functions/icons';
import { useProjectFields } from '../../forms/ProjectForms';

export function ProjectTable({ partId }: { partId?: number }) {
  const table = useTable(
    partId ? `project-list-part-${partId}` : 'project-list'
  );

  const user = useUserState();
  const [selectedProject, setSelectedProject] = useState<number>(-1);

  /* ---------------- Create ---------------- */
  const createProject = useCreateApiFormModal({
    url: ApiEndpoints.project_list,
    title: t`New Project`,
    fields: useProjectFields({ create: true }),
    follow: true,
    modelType: ModelType.project,
    table
  });

  /* ---------------- Edit ---------------- */
  const editProject = useEditApiFormModal({
    url: ApiEndpoints.project_list,
    pk: selectedProject,
    title: t`Edit Project`,
    fields: useProjectFields({ create: false }),
    onFormSuccess: table.refreshTable
  });

  /* ---------------- Delete ---------------- */
  const deleteProject = useDeleteApiFormModal({
    url: ApiEndpoints.project_list,
    pk: selectedProject,
    title: t`Delete Project`,
    onFormSuccess: table.refreshTable
  });

  /* ---------------- Row actions ---------------- */
  const rowActions = useCallback(
    (record: any): RowAction[] => [
      RowEditAction({
        hidden: !user.hasChangeRole(UserRoles.project),
        onClick: () => {
          setSelectedProject(record.pk);
          editProject.open();
        }
      }),
      RowDeleteAction({
        hidden: !user.hasDeleteRole(UserRoles.project),
        onClick: () => {
          setSelectedProject(record.pk);
          deleteProject.open();
        }
      })
    ],
    [user, editProject, deleteProject]
  );

  /* ---------------- Table actions ---------------- */
  const tableActions = useMemo(() => {
    return [
      <AddItemButton
        key='add-project'
        hidden={!user.hasAddRole(UserRoles.project)}
        tooltip={t`Add Project`}
        onClick={() => createProject.open()}
      />
    ];
  }, [user, table.selectedIds]);

  return (
    <>
      {createProject.modal}
      {editProject.modal}
      {deleteProject.modal}

      <InvenTreeTable
        url={apiUrl(ApiEndpoints.project_list)}
        tableState={table}
        columns={[
          {
            accessor: 'name',
            title: t`Project`,
            sortable: true,
          },
          {
            accessor: 'status',
            title: t`Status`,
            sortable: true
          },
          {
            accessor: 'users',
            title: t`Users`,
            render: (r: any) => r.users?.length ?? 0
          },
          {
            accessor: 'parts',
            title: t`Parts`,
            render: (r: any) => r.parts?.length ?? 0
          },
          {
            accessor: 'created',
            title: t`Created`,
            sortable: true
          }
        ]}
        props={{
          modelType: ModelType.project,
          enableSelection: true,
          rowActions,
          tableActions,
          params: {
            ...(partId ? { part: partId } : {})
          }
        }}
      />
    </>
  );
}
