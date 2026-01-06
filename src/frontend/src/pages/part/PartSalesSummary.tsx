import { t } from '@lingui/core/macro';
import { ApiEndpoints } from '@lib/enums/ApiEndpoints';
import { useInstance } from '../../hooks/UseInstance';
import {OrderExportFilters} from './OrderExportControls';

import {
  Card,
  SimpleGrid,
  Text,
  Group,
  Divider,
  Stack
} from '@mantine/core';
import {
  IconShoppingCart,
  IconTruckDelivery,
  IconClock,
  IconTruckReturn,
  IconFileInvoice,
  IconClipboardList,
  IconList,
  IconCheck,
  IconBox
} from '@tabler/icons-react';

interface SalesQuantity {
  total: number;
  shipped: number;
  not_shipped: number;
  returned: number;
}

interface SalesOrders {
  total: number;
  pending: number;
  in_progress: number;
  completed: number;
  returned: number;
}

interface CountrySalesSummary {
  quantity: SalesQuantity;
  orders: SalesOrders;
}

interface SalesSummary {
  overall: CountrySalesSummary;
  by_country: {
    india?: CountrySalesSummary;
    india_gujarat?: CountrySalesSummary;
    usa?: CountrySalesSummary;
    international?: CountrySalesSummary;
  };
}


interface PurchaseSummary {
  ordered: number;
  received: number;
  pending: number;
  orders: {
    total: number;
    open: number;
    completed: number;
  };
}

interface PartCapabilities {
  saleable: boolean;
  purchaseable: boolean;
}

interface OrderSummaryResponse {
  capabilities: {
    saleable: boolean;
    purchaseable: boolean;
  };
  sales?: SalesSummary;
  purchase?: PurchaseSummary;
}

function SalesSummaryBlock({
  data,
  partId
}: {
  data: SalesSummary;
  partId: number;
}) {

  const overall = data.overall;

const renderCountry = (
  title: string,
  country?: CountrySalesSummary
) => {
  if (!country) {
    return null; // ✅ safe guard
  }

  const q = country.quantity;
  const o = country.orders;

  return (
    <>
    
      <Divider my="sm" />
      <Text size="sm" fw={600}>{title}</Text>

      {/* Quantity */}
      <Text size="xs" fw={500} mt="xs">{t`Quantity`}</Text>
      <SimpleGrid cols={4} mt="xs">
        <Stat label={t`Total`} value={q.total} />
        <Stat label={t`Shipped`} value={q.shipped} />
        <Stat label={t`Not Shipped`} value={q.not_shipped} />
        <Stat label={t`Returned`} value={q.returned} />
      </SimpleGrid>

      {/* Orders */}
      <Text size="xs" fw={500} mt="sm">{t`Orders`}</Text>
      <SimpleGrid cols={5} mt="xs">
        <Stat label={t`Total`} value={o.total} />
        <Stat label={t`Pending`} value={o.pending} />
        <Stat label={t`In Progress`} value={o.in_progress} />
        <Stat label={t`Completed`} value={o.completed} />
        <Stat label={t`Returned`} value={o.returned} />
      </SimpleGrid>
    </>
  );
};

  const q = overall.quantity;
  const o = overall.orders;

  return (
  <Card withBorder radius="md">

      {/* ✅ EXPORT CONTROLS */}
      <OrderExportFilters partId={partId} />

      <Text fw={700}>{t`Sales Summary (Overall)`}</Text>

      {/* OVERALL QUANTITY */}
      <Text size="sm" fw={500} mt="sm">{t`Quantity`}</Text>
      <SimpleGrid cols={4} mt="xs">
        <Stat label={t`Total`} value={q.total} />
        <Stat label={t`Shipped`} value={q.shipped} />
        <Stat label={t`Not Shipped`} value={q.not_shipped} />
        <Stat label={t`Returned`} value={q.returned} />
      </SimpleGrid>

      {/* OVERALL ORDERS */}
      <Divider my="sm" />
      <Text size="sm" fw={500}>{t`Orders`}</Text>
      <SimpleGrid cols={5} mt="xs">
        <Stat label={t`Total`} value={o.total} />
        <Stat label={t`Pending`} value={o.pending} />
        <Stat label={t`In Progress`} value={o.in_progress} />
        <Stat label={t`Completed`} value={o.completed} />
        <Stat label={t`Returned`} value={o.returned} />
      </SimpleGrid>

      {/* COUNTRY BREAKDOWN */}
      {data.by_country.india && renderCountry(t`India`, data.by_country.india)}
      {data.by_country.india_gujarat && renderCountry(t`India (Gujarat)`, data.by_country.india_gujarat)}
      {data.by_country.usa && renderCountry(t`USA`, data.by_country.usa)}
      {data.by_country.international && renderCountry(t`International`, data.by_country.international)}
    </Card>
  );
}

function PurchaseSummaryBlock({ data }: { data: PurchaseSummary }) {
  return (
    <Card withBorder radius="md">
      <Text fw={600}>{t`Purchase Summary`}</Text>

      {/* ===== Quantity ===== */}
      <Text size="sm" fw={500} mt="sm">
        {t`Quantity`}
      </Text>

      <SimpleGrid cols={2} mt="xs">
        <Stat label={t`Ordered`} value={data.ordered} />
        <Stat label={t`Received`} value={data.received} />
        <Stat label={t`Pending`} value={data.pending} />
      </SimpleGrid>

      <Divider my="sm" />

      {/* ===== Orders ===== */}
      <Text size="sm" fw={500}>
        {t`Orders`}
      </Text>

      <SimpleGrid cols={3} mt="xs">
        <Stat label={t`Total`} value={data.orders.total} />
        <Stat label={t`Open`} value={data.orders.open} />
        <Stat label={t`Completed`} value={data.orders.completed} />
      </SimpleGrid>
    </Card>
  );
}


export default function PartOrderSummary({
  partId,
  saleable,
  purchaseable
}: {
  partId: number;
  saleable: boolean;
  purchaseable: boolean;
}) {
  const { instance, isLoaded } = useInstance<OrderSummaryResponse>({
    endpoint: ApiEndpoints.part_order_summary,
    pk: partId,
    pathParams: { extra: 'order-summary' }
  });

  if (!isLoaded || !instance) {
    return <Text size="sm">{t`Loading order summary…`}</Text>;
  }

  return (
    <SimpleGrid cols={saleable && purchaseable ? 2 : 1} spacing="md">
        {saleable && instance.sales && (
          <SalesSummaryBlock
            data={instance.sales}
            partId={partId}
          />
        )}


      {purchaseable && instance.purchase && (
        <PurchaseSummaryBlock data={instance.purchase} />
      )}
    </SimpleGrid>
  );
}

/* ---------- Reusable stat card ---------- */

function Stat({
  icon,
  label,
  value,
  highlight = false
}: {
  icon?: React.ReactNode;
  label: string;
  value: number;
  highlight?: boolean;
}) {
  return (
    <Card withBorder radius="md" p="sm" bg={highlight ? 'blue.0' : undefined}>
      <Group gap="xs">
        {icon}
        <Text size="sm" fw={500}>
          {label}
        </Text>
      </Group>
      <Text size="xl" fw={700}>
        {value}
      </Text>
    </Card>
  );
}
