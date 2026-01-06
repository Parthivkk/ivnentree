import { Button, Select, Group } from '@mantine/core';
import { IconDownload } from '@tabler/icons-react';
import { useState } from 'react';

export function OrderExportFilters({ partId }: { partId: number }) {
const [region, setRegion] = useState<string | null>(''); // ✅ NOT null
const [status, setStatus] = useState<string | null>(''); // ✅ NOT null
const [batch, setBatch] = useState<string | null>(''); // ✅ NOT null

  const download = () => {
    const params = new URLSearchParams();

    if (region) params.append('region', region);
    if (status) params.append('status', status);
    if (batch) params.append('batch', batch);

    window.open(
      `/api/part/${partId}/order-export/?${params.toString()}`,
      '_blank'
    );
  };

  return (
    <Group align="end">
<Select
  label="Region"
  data={[
    { value: '', label: 'All Regions' },   // ✅ DEFAULT
    { value: 'india', label: 'India' },
    { value: 'gujarat', label: 'India (Gujarat)' },
    { value: 'usa', label: 'USA' },
    { value: 'international', label: 'International (All)' },
    { value: 'international_non_usa', label: 'International (Non-USA)' },
  ]}
  value={region}
  onChange={setRegion}
  clearable
/>

<Select
  label="Order Status"
  data={[
    { value: '', label: 'All Statuses' },  // ✅ DEFAULT
    { value: '10', label: 'Pending' },
    { value: '15', label: 'In Progress' },
    { value: '20', label: 'Shipped' },
    { value: '25', label: 'On Hold' },
    { value: '30', label: 'Complete' },
    // { value: '60', label: 'Returned' },
  ]}
  value={status}
  onChange={setStatus}
  clearable
/>

<Select
  label="Batch"
  data={[
    { value: '', label: 'All Batches' },   // ✅ DEFAULT
    { value: '0', label: 'No Batch' },
    { value: '1', label: 'Batch 1' },
    { value: '2', label: 'Batch 2' },
  ]}
  value={batch}
  onChange={setBatch}
  clearable
/>


      <Button
        leftSection={<IconDownload size={16} />}
        onClick={download}
      >
        Download Excel
      </Button>
    </Group>
  );
}
