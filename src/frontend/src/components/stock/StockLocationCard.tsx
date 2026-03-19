import { t } from '@lingui/core/macro';
import {
    Badge,
    Card,
    Group,
    SimpleGrid,
    Stack,
    Text,
    Tooltip
} from '@mantine/core';
import { IconBox, IconLayoutGrid, IconLock } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';

import { getDetailUrl } from '@lib/functions/Navigation';
import { ModelType } from '@lib/enums/ModelType';
import { ApiIcon } from '../items/ApiIcon';

interface StockLocationCardProps {
    record: any;
    groupMap: Record<number, string>;
    onEdit?: (pk: number) => void;
}

function LocationCard({ record, groupMap, onEdit }: Readonly<StockLocationCardProps>) {
    const navigate = useNavigate();
    const isRestricted = Array.isArray(record.group_permissions) && record.group_permissions.length > 0;

    return (
        <Card
            withBorder
            radius='md'
            padding='md'
            style={{ cursor: 'pointer' }}
            onClick={() => navigate(getDetailUrl(ModelType.stocklocation, record.pk))}
        >
            <Stack gap='xs'>
                {/* Header: icon + name + lock badge */}
                <Group justify='space-between' wrap='nowrap'>
                    <Group gap='xs' wrap='nowrap' style={{ minWidth: 0 }}>
                        {record.icon ? (
                            <ApiIcon name={record.icon} size={18} />
                        ) : (
                            <IconLayoutGrid size={18} />
                        )}
                        <Text fw={600} size='sm' truncate>
                            {record.name}
                        </Text>
                    </Group>
                    {isRestricted && (
                        <Tooltip label={t`Restricted location`}>
                            <IconLock size={16} color='orange' />
                        </Tooltip>
                    )}
                </Group>

                {/* Description */}
                {record.description && (
                    <Text size='xs' c='dimmed' lineClamp={2}>
                        {record.description}
                    </Text>
                )}

                {/* Stats row */}
                <Group gap='sm'>
                    <Tooltip label={t`Stock items`}>
                        <Group gap={4}>
                            <IconBox size={14} />
                            <Text size='xs'>{record.items ?? 0}</Text>
                        </Group>
                    </Tooltip>
                    {record.sublocations > 0 && (
                        <Tooltip label={t`Sublocations`}>
                            <Group gap={4}>
                                <IconLayoutGrid size={14} />
                                <Text size='xs'>{record.sublocations}</Text>
                            </Group>
                        </Tooltip>
                    )}
                    {record.location_type_detail?.name && (
                        <Badge size='xs' variant='light' color='blue'>
                            {record.location_type_detail.name}
                        </Badge>
                    )}
                </Group>

                {/* Group permission badges */}
                {isRestricted && (
                    <Group gap={4} wrap='wrap'>
                        {(record.group_permissions as number[]).map((gid) => (
                            <Badge key={gid} size='xs' variant='outline' color='orange'>
                                {groupMap[gid] ?? `Group ${gid}`}
                            </Badge>
                        ))}
                    </Group>
                )}
            </Stack>
        </Card>
    );
}

interface StockLocationCardGridProps {
    records: any[];
    groupMap: Record<number, string>;
    onEdit?: (pk: number) => void;
}

export function StockLocationCardGrid({
    records,
    groupMap,
    onEdit
}: Readonly<StockLocationCardGridProps>) {
    if (records.length === 0) {
        return (
            <Text c='dimmed' ta='center' py='xl'>
                {t`No locations found`}
            </Text>
        );
    }

    return (
        <SimpleGrid cols={{ base: 1, sm: 2, md: 3, lg: 4 }} spacing='md'>
            {records.map((record) => (
                <LocationCard
                    key={record.pk}
                    record={record}
                    groupMap={groupMap}
                    onEdit={onEdit}
                />
            ))}
        </SimpleGrid>
    );
}
