// import { useCallback, useMemo } from 'react';

// import { ApiEndpoints } from '@lib/enums/ApiEndpoints';
// import { ModelType } from '@lib/enums/ModelType';
// import { useInstance } from './UseInstance';
// import useStatusCodes from './UseStatusCodes';

// /*
//  * Custom hook for managing the state of a data import session
//  */

// export type ImportSessionState = {
//   sessionId: number;
//   sessionData: any;
//   setSessionData: (data: any) => void;
//   refreshSession: () => void;
//   sessionQuery: any;
//   status: number;
//   availableFields: Record<string, any>;
//   availableColumns: string[];
//   mappedFields: any[];
//   columnMappings: any[];
//   fieldDefaults: any;
//   fieldOverrides: any;
//   fieldFilters: any;
//   rowCount: number;
//   completedRowCount: number;
// };

// export function useImportSession({
//   sessionId
// }: {
//   sessionId: number;
// }): ImportSessionState {
//   // Query manager for the import session
//   const {
//     instance: sessionData,
//     setInstance,
//     refreshInstance: refreshSession,
//     instanceQuery: sessionQuery
//   } = useInstance({
//     endpoint: ApiEndpoints.import_session_list,
//     pk: sessionId,
//     defaultValue: {}
//   });

//   const setSessionData = useCallback((data: any) => {
//     setInstance(data);
//   }, []);

//   const importSessionStatus = useStatusCodes({
//     modelType: ModelType.importsession
//   });

//   // Current step of the import process
//   const status: number = useMemo(() => {
//     return sessionData?.status ?? importSessionStatus.INITIAL;
//   }, [sessionData, importSessionStatus]);

//   // List of available writeable database field definitions
//   const availableFields: any[] = useMemo(() => {
//     return sessionData?.available_fields ?? [];
//   }, [sessionData]);

//   // List of available data file columns
//   const availableColumns: string[] = useMemo(() => {
//     let cols = sessionData?.columns ?? [];

//     // Filter out any blank or duplicate columns
//     cols = cols.filter((col: string) => !!col);
//     cols = cols.filter(
//       (col: string, index: number) => cols.indexOf(col) === index
//     );

//     return cols;
//   }, [sessionData.columns]);

//   const columnMappings: any[] = useMemo(() => {
//     let mapping =
//       sessionData?.column_mappings?.map((mapping: any) => ({
//         ...mapping,
//         ...(availableFields[mapping.field] ?? {})
//       })) ?? [];

//     mapping = mapping.sort((a: any, b: any) => {
//       if (a?.required && !b?.required) return -1;
//       if (!a?.required && b?.required) return 1;
//       return 0;
//     });

//     return mapping;
//   }, [sessionData, availableColumns]);

//   // List of field which have been mapped to columns
//   const mappedFields: any[] = useMemo(() => {
//     return (
//       sessionData?.column_mappings?.filter((column: any) => !!column.column) ??
//       []
//     );
//   }, [sessionData]);

//   const fieldDefaults: any = useMemo(() => {
//     return sessionData?.field_defaults ?? {};
//   }, [sessionData]);

//   const fieldOverrides: any = useMemo(() => {
//     return sessionData?.field_overrides ?? {};
//   }, [sessionData]);

//   const fieldFilters: any = useMemo(() => {
//     return sessionData?.field_filters ?? {};
//   }, [sessionData]);

//   const rowCount: number = useMemo(() => {
//     return sessionData?.row_count ?? 0;
//   }, [sessionData]);

//   const completedRowCount: number = useMemo(() => {
//     return sessionData?.completed_row_count ?? 0;
//   }, [sessionData]);

//   return {
//     sessionData,
//     setSessionData,
//     sessionId,
//     refreshSession,
//     sessionQuery,
//     status,
//     availableFields,
//     availableColumns,
//     columnMappings,
//     mappedFields,
//     fieldDefaults,
//     fieldOverrides,
//     fieldFilters,
//     rowCount,
//     completedRowCount
//   };
// }
import { useCallback, useMemo } from 'react';

import { ApiEndpoints } from '@lib/enums/ApiEndpoints';
import { ModelType } from '@lib/enums/ModelType';
import { useInstance } from './UseInstance';
import useStatusCodes from './UseStatusCodes';

export type ImportSessionState = {
  sessionId: number;
  sessionData: any;
  setSessionData: (data: any) => void;
  refreshSession: () => void;
  sessionQuery: any;
  status: number;
  availableFields: Record<string, any>;
  availableColumns: string[];
  mappedFields: any[];
  columnMappings: any[];
  fieldDefaults: any;
  fieldOverrides: any;
  fieldFilters: any;
  rowCount: number;
  completedRowCount: number;
};

export function useImportSession({
  sessionId
}: {
  sessionId: number;
}): ImportSessionState {
  const {
    instance: sessionData,
    setInstance,
    refreshInstance: refreshSession,
    instanceQuery: sessionQuery
  } = useInstance({
    endpoint: ApiEndpoints.import_session_list,
    pk: sessionId,
    defaultValue: {},
    updateInterval: 1000  // 🔴 ADD THIS - Auto refresh every 1 second
  });

  const setSessionData = useCallback((data: any) => {
    setInstance(data);
  }, []);

  const importSessionStatus = useStatusCodes({
    modelType: ModelType.importsession
  });

  // Current step of the import process
  const status: number = useMemo(() => {
    return sessionData?.status ?? importSessionStatus.INITIAL ?? 0;
  }, [sessionData?.status, importSessionStatus]);

  // List of available writeable database field definitions
  const availableFields: any[] = useMemo(() => {
    return sessionData?.available_fields ?? [];
  }, [sessionData?.available_fields]);

  // List of available data file columns
  const availableColumns: string[] = useMemo(() => {
    let cols = sessionData?.columns ?? [];
    cols = cols.filter((col: string) => !!col);
    cols = cols.filter(
      (col: string, index: number) => cols.indexOf(col) === index
    );
    return cols;
  }, [sessionData?.columns]);

  const columnMappings: any[] = useMemo(() => {
    let mapping =
      sessionData?.column_mappings?.map((mapping: any) => ({
        ...mapping,
        ...(availableFields[mapping.field] ?? {})
      })) ?? [];

    mapping = mapping.sort((a: any, b: any) => {
      if (a?.required && !b?.required) return -1;
      if (!a?.required && b?.required) return 1;
      return 0;
    });

    return mapping;
  }, [sessionData?.column_mappings, availableFields]);

  const mappedFields: any[] = useMemo(() => {
    return (
      sessionData?.column_mappings?.filter((column: any) => !!column.column) ??
      []
    );
  }, [sessionData?.column_mappings]);

  const fieldDefaults: any = useMemo(() => {
    return sessionData?.field_defaults ?? {};
  }, [sessionData?.field_defaults]);

  const fieldOverrides: any = useMemo(() => {
    return sessionData?.field_overrides ?? {};
  }, [sessionData?.field_overrides]);

  const fieldFilters: any = useMemo(() => {
    return sessionData?.field_filters ?? {};
  }, [sessionData?.field_filters]);

  const rowCount: number = useMemo(() => {
    return sessionData?.row_count ?? 0;
  }, [sessionData?.row_count]);

  const completedRowCount: number = useMemo(() => {
    return sessionData?.completed_row_count ?? 0;
  }, [sessionData?.completed_row_count]);

  return {
    sessionData,
    setSessionData,
    sessionId,
    refreshSession,
    sessionQuery,
    status,
    availableFields,
    availableColumns,
    columnMappings,
    mappedFields,
    fieldDefaults,
    fieldOverrides,
    fieldFilters,
    rowCount,
    completedRowCount
  };
}