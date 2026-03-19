import { t } from '@lingui/core/macro';
import { Alert, Group, Stack, Switch, Text } from '@mantine/core';
import { useEffect, useState } from 'react';
import { api } from '../../../App';
import { apiUrl } from '@lib/functions/Api';
import { ApiEndpoints } from '@lib/enums/ApiEndpoints';

interface GroupRecord {
    pk: number;
    name: string;
}

/**
 * A custom field component that fetches all groups and displays them as toggles.
 * Selected group IDs are passed back via field.onChange().
 */
export function GroupPermissionSelector({ field }: Readonly<{ field: any }>) {
    const [groups, setGroups] = useState<GroupRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    // Selected group IDs (stored as array in the form field value)
    const selectedIds: number[] = Array.isArray(field.value) ? field.value : [];

    useEffect(() => {
        api
            .get(apiUrl(ApiEndpoints.group_list), { params: { limit: 200 } })
            .then((res) => {
                const results = res.data?.results ?? res.data ?? [];
                setGroups(results);
            })
            .catch(() => setError(true))
            .finally(() => setLoading(false));
    }, []);

    const toggle = (groupId: number, checked: boolean) => {
        const updated = checked
            ? [...selectedIds, groupId]
            : selectedIds.filter((id) => id !== groupId);
        field.onChange(updated);
    };

    if (error) {
        return (
            <Alert color='red'>{t`Failed to load groups`}</Alert>
        );
    }

    if (loading) {
        return <Text size='sm' c='dimmed'>{t`Loading groups...`}</Text>;
    }

    if (groups.length === 0) {
        return <Text size='sm' c='dimmed'>{t`No groups available`}</Text>;
    }

    return (
        <Stack gap='xs'>
            <Text size='sm' fw={500}>{t`Restrict visibility to groups`}</Text>
            <Text size='xs' c='dimmed'>
                {t`If any group is selected, only that group's members (and staff) can see this location. Leave all off to keep public.`}
            </Text>
            {groups.map((grp) => (
                <Group key={grp.pk} justify='space-between'>
                    <Text size='sm'>{grp.name}</Text>
                    <Switch
                        checked={selectedIds.includes(grp.pk)}
                        onChange={(e) => toggle(grp.pk, e.currentTarget.checked)}
                    />
                </Group>
            ))}
        </Stack>
    );
}
