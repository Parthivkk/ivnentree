import { t } from '@lingui/core/macro';
import type { ApiFormFieldSet } from '@lib/types/Forms';
import { ApiEndpoints } from '@lib/enums/ApiEndpoints';
import { ModelType } from '@lib/enums/ModelType';
import { apiUrl } from '@lib/functions/Api';

export function useProjectFields({
  create = false
}: {
  create?: boolean;
}): ApiFormFieldSet {
  return {
    name: {
      label: t`Project Name`,
      required: true
    },

    description: {
      label: t`Description`
    },

    status: {
      field_type: 'choice',
      choices: [
        { value: 'draft', display_name: t`Draft` },
        { value: 'active', display_name: t`Active` },
        { value: 'completed', display_name: t`Completed` },
        { value: 'archived', display_name: t`Archived` }
      ],
      default: 'draft'
    },

    // ...(create
    //   ? {}
    //   : {
    //       users: {
    //         label: t`Users`,
    //         field_type: 'related field',
    //         api_url: apiUrl(ApiEndpoints.user_list),   // ✅ FIX
    //         model: ModelType.user              // ✅ FIX
    //       },

    //       parts: {
    //         label: t`Parts`,
    //         field_type: 'related field',
    //         api_url: apiUrl(ApiEndpoints.part_list),   // ✅ FIX
    //         model: ModelType.part              // ✅ FIX
    //       }
    //     })
  };
}
