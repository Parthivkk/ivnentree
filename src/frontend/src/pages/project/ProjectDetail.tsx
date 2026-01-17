import { t } from '@lingui/core/macro';
import { Stack, Divider, Alert } from '@mantine/core';
import { useParams, useNavigate } from 'react-router-dom';

import { ApiEndpoints } from '@lib/enums/ApiEndpoints';
import { ModelType } from '@lib/enums/ModelType';
import { UserRoles } from '@lib/enums/Roles';

import { useInstance } from '../../hooks/UseInstance';
import {
  useEditApiFormModal,
  useDeleteApiFormModal
} from '../../hooks/UseForm';
import { useUserState } from '../../states/UserState';

import InstanceDetail from '../../components/nav/InstanceDetail';
import { PageDetail } from '../../components/nav/PageDetail';
import { DetailsTable } from '../../components/details/Details';

import {
  OptionsActionDropdown,
  EditItemAction,
  DeleteItemAction
} from '../../components/items/ActionDropdown';

import { ProjectUsersTable } from '../../tables/project/ProjectUsersTable';
import { ProjectPartsTable } from '../../tables/project/ProjectPartsTable';

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = useUserState();

  const {
    instance: project,
    instanceQuery,
    refreshInstance
  } = useInstance({
    endpoint: ApiEndpoints.project_list,
    pk: id
  });

  if (!project) return null;

  /* ---------------- EDIT PROJECT ---------------- */
  const editProject = useEditApiFormModal({
    url: ApiEndpoints.project_list,
    pk: project.id, 
    title: t`Edit Project`,
    fields: {
      name: { required: true },
      description: {},
      status: {}
    },
    onFormSuccess: refreshInstance
  });

  /* ---------------- DELETE PROJECT ---------------- */
  const deleteProject = useDeleteApiFormModal({
    url: ApiEndpoints.project_list,
    pk: project.id,
    title: t`Delete Project`,
    onFormSuccess: () => navigate('/project/'),
    preFormContent: (
      <Alert color="red" title={t`This action cannot be undone`}>
        {t`Are you sure you want to delete this project?`}
      </Alert>
    )
  });

  return (
    <>
      {editProject.modal}
      {deleteProject.modal}

      <InstanceDetail query={instanceQuery}>
        <Stack gap="xs">
          <PageDetail
            title={project.name}
            subtitle={project.description}
            actions={[
              <OptionsActionDropdown
                tooltip={t`Project Actions`}
                actions={[
                  EditItemAction({
                    hidden: !user.hasChangeRole(UserRoles.project),
                    onClick: editProject.open
                  }),
                  DeleteItemAction({
                    hidden: !user.hasDeleteRole(UserRoles.project),
                    onClick: deleteProject.open
                  })
                ]}
              />
            ]}
          />

          <DetailsTable
            fields={[
              { name: 'name', label: t`Name`, type: 'string' },
              { name: 'description', label: t`Description`, type: 'string' },
              { name: 'status', label: t`Status`, type: 'string' }
            ]}
            item={project}
          />

          <Divider label={t`Users`} />
          <ProjectUsersTable projectId={project.id} />

          <Divider label={t`Parts`} />
          <ProjectPartsTable projectId={project.id} />
        </Stack>
      </InstanceDetail>
    </>
  );
}
