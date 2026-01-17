import { t } from '@lingui/core/macro';
import { InvenTreeTable } from '../InvenTreeTable';
import { AddItemButton } from '../../components/buttons/AddItemButton';
import { useCreateApiFormModal } from '../../hooks/UseForm';
import { useTable } from '../../hooks/UseTable';
import { ApiEndpoints } from '@lib/enums/ApiEndpoints';
import { ModelType } from '@lib/enums/ModelType';
import { IconTrash } from '@tabler/icons-react';
import { useApi } from '../../contexts/ApiContext';
import { apiUrl } from '@lib/functions/Api';
import { useNavigate } from 'react-router-dom';
import { getDetailUrl, navigateToLink } from '@lib/functions/Navigation';

export function ProjectUsersTable({ projectId }: { projectId: number }) {
  const api = useApi();
  const navigate = useNavigate();

  const table = useTable(`project-users-${projectId}`);

  const addUser = useCreateApiFormModal({
    url: ApiEndpoints.project_user_list,
    title: t`Add User`,
    fields: {
      project: { hidden: true },
      user: {
        field_type: 'related field',
        api_url: apiUrl(ApiEndpoints.user_list),
        model: ModelType.user,
        required: true
      }
    },
    initialData: { project: projectId },
    onFormSuccess: () => table.refreshTable()
  });

  return (
    <>
      {addUser.modal}

      <InvenTreeTable
        url={ApiEndpoints.project_user_list}
        tableState={table}
        columns={[
          {
            accessor: 'user_detail',
            title: t`User`
          }
        ]}
        props={{
          params: { project: projectId },

          // ✅ Correct navigation
          onCellClick: ({ record, event }) => {
            const userPk = record?.user;
            if (userPk) {
              const url = getDetailUrl(ModelType.user, userPk);
              navigateToLink(url, navigate, event);
            }
          },

          rowActions: (record) => [
            {
              title: t`Remove`,
              icon: <IconTrash />,
              color: 'red',
              onClick: async () => {
                await api.delete(
                  `${ApiEndpoints.project_user_list}${record.id}/`
                );
                table.refreshTable();
              }
            }
          ],

          tableActions: [
            <AddItemButton
              key="add-user"
              tooltip={t`Add User`}
              onClick={() => addUser.open()}
            />
          ]
        }}
      />
    </>
  );
}
