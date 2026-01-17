import { t } from '@lingui/core/macro';
import { InvenTreeTable } from '../InvenTreeTable';
import { AddItemButton } from '../../components/buttons/AddItemButton';
import { useCreateApiFormModal } from '../../hooks/UseForm';
import { ApiEndpoints } from '@lib/enums/ApiEndpoints';
import { ModelType } from '@lib/enums/ModelType';
import { useApi } from '../../contexts/ApiContext';
import { useTable } from '../../hooks/UseTable';
import { IconTrash, IconUpload } from '@tabler/icons-react';
import { apiUrl } from '@lib/functions/Api';
import { useMemo, useState } from 'react';
import ImporterDrawer from '../../components/importer/ImporterDrawer';
import { dataImporterSessionFields } from '../../forms/ImporterForms';
import { PartColumn } from '../ColumnRenderers';
import { useNavigate } from 'react-router-dom';
import { getDetailUrl, navigateToLink } from '@lib/functions/Navigation';
import { ActionButton } from '../../components/buttons/ActionButton';

export function ProjectPartsTable({ projectId }: { projectId: number }) {
  const api = useApi();
  const table = useTable(`project-parts-${projectId}`);

  /* ---------------- Add single part ---------------- */
  const addPart = useCreateApiFormModal({
    url: ApiEndpoints.project_part_list,
    title: t`Add Part`,
    fields: {
      project: { hidden: true },
      part: {
        field_type: 'related field',
        api_url: apiUrl(ApiEndpoints.part_list),
        model: ModelType.part,
        required: true
      }
    },
    initialData: { project: projectId },
    onFormSuccess: () => table.refreshTable()
  });

  /* ---------------- Import Project Parts ---------------- */
  const [importSessionId, setImportSessionId] = useState<number | undefined>();
  const [importOpen, setImportOpen] = useState(false);
  const navigate = useNavigate();

  const importSessionFields = useMemo(() => {
    const fields = dataImporterSessionFields();

    // REQUIRED
    fields.model_type.hidden = true;
    fields.model_type.value = 'projectpart';

    // Auto-fill project
    fields.field_overrides.value = {
      project: projectId
    };

    return fields;
  }, [projectId]);

  const importProjectParts = useCreateApiFormModal({
    url: ApiEndpoints.import_session_list, // /api/importer/session/
    title: t`Import Project Parts`,
    fields: importSessionFields,
    onFormSuccess: (response: any) => {
      setImportSessionId(response.pk);
      setImportOpen(true);
    }
  });

  return (
    <>
      {addPart.modal}
      {importProjectParts.modal}

      {/* ---------------- Import Drawer ---------------- */}
      <ImporterDrawer
        sessionId={importSessionId ?? -1}
        opened={importOpen}
        onClose={() => {
          setImportOpen(false);
          setImportSessionId(undefined);
          table.refreshTable();
        }}
      />

      <InvenTreeTable
        url={ApiEndpoints.project_part_list}
        tableState={table}
        columns={[
          {
            accessor: 'part_detail',
            title: t`Part`,
            render: (record) =>
              PartColumn({ part: record.part_detail })
          },
          {
            accessor: 'part_detail.description',
            title: t`Description`
          }
        ]}
          props={{
            params: { project: projectId },

            // ✅ Correct navigation
            onCellClick: ({ record, event }) => {
              const partPk = record?.part_detail?.pk;
              if (partPk) {
                const url = getDetailUrl(ModelType.part, partPk);
                navigateToLink(url, navigate, event);
              }
            },
          tableActions: [
            <AddItemButton
              key="add-part"
              tooltip={t`Add Part`}
              onClick={() => addPart.open()}
            />,
            <ActionButton
              key="import-part"
              tooltip={t`Import Parts`}
              icon={<IconUpload />}
              color="blue"
              onClick={() => importProjectParts.open()}
            />
          ]
        }}
      />
    </>
  );
}
