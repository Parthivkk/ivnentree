import { t } from '@lingui/core/macro';
import { CloseButton, TextInput, Select, Group } from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { IconSearch } from '@tabler/icons-react';
import { useEffect, useState } from 'react';

interface SearchField {
    value: string;
    label: string;
}

export function AdvancedTableSearch({
    disabled,
    searchCallback,
    searchFields = [
        { value: 'all', label: t`All Fields` },
        { value: 'order_id', label: t`Order ID` },
        { value: 'customer__name', label: t`Customer Name` },
        { value: 'customer__individual_name', label: t`Individual Name` },
        { value: 'customer__email', label: t`Email` },
        { value: 'reference', label: t`Reference` },
        { value: 'customer_reference', label: t`Customer Reference` },
        { value: 'wordpress_order_id', label: t`WordPress Order ID` }
    ],
    defaultField = 'all',
    setPage // <- Add setPage to reset page when search or field changes
}: Readonly<{
    disabled?: boolean;
    searchCallback: (searchTerm: string, searchField: string) => void;
    searchFields?: SearchField[];
    defaultField?: string;
    setPage: (page: number) => void; // <- Add setPage function to reset page
}>) {
    const [value, setValue] = useState<string>('');  // Search term
    const [selectedField, setSelectedField] = useState<string>(defaultField);  // Search field
    const [searchText] = useDebouncedValue(value, 500); // Debounced value of the search term

    // Call searchCallback and reset page when search term or field changes
    useEffect(() => {
        console.log('Search change:', { searchText, selectedField });

        searchCallback(searchText, selectedField);
        setPage(1);
    }, [searchText, selectedField]);


    // const handleClear = () => {
    //     setValue(''); // Clear search term
    //     searchCallback('', selectedField); // Clear search term in callback
    //     setPage(1); // Reset to first page when clearing the search
    // };
    const handleClear = () => {
        setValue('');
    };


    const handleFieldChange = (newField: string | null) => {
        const field = newField || defaultField;
        setSelectedField(field);
        // If there's an active search, re-trigger the callback with the new field
        if (value) {
            searchCallback(value, field);
        }
    };

    return (
        <Group gap="xs" wrap="nowrap">
            <Select
                value={selectedField}
                onChange={handleFieldChange}
                data={searchFields}
                disabled={disabled}
                w={180}
                placeholder={t`Search in...`}
                comboboxProps={{ zIndex: 1000 }}
                aria-label="search-field-select"
            />

            <TextInput
                value={value}
                disabled={disabled}
                aria-label='advanced-table-search-input'
                leftSection={<IconSearch />}
                placeholder={t`Search`}
                onChange={(event) => setValue(event.target.value)}  // Update search term
                style={{ flex: 1, minWidth: 200 }}
                rightSection={
                    value.length > 0 ? (
                        <CloseButton
                            size='xs'
                            onClick={handleClear}
                            aria-label="clear-search"
                        />
                    ) : null
                }
            />
        </Group>
    );
}

