import { ManufacturerPartTable } from '../../tables/purchasing/ManufacturerPartTable';

export default function PartManufacturerDetail({
    partId
}: Readonly<{ partId: number }>) {
    return <ManufacturerPartTable params={{ part: partId }} />;
}
