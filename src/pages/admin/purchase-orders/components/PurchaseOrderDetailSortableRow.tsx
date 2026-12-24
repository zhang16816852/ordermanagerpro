import type { PurchaseOrderItem } from '../types';
import { TableRow, TableCell } from '@/components/ui/table';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { useSortable } from '@dnd-kit/sortable';

export function PurchaseOrderDetailSortableRow({
  item,
  children,
  fullyBound,
}: {
  item: PurchaseOrderItem;
  children: React.ReactNode;
  fullyBound?: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.45 : 1 };
  return (
    <TableRow ref={setNodeRef} style={style} {...attributes} className={fullyBound ? 'bg-green-50/50 [&>td]:font-semibold [&>td]:border-green-500 [&>td]:border-y-2 [&>td:first-child]:border-l-2 [&>td:last-child]:border-r-2' : ''}>
      <TableCell {...listeners} className="cursor-grab active:cursor-grabbing w-8 text-center text-muted-foreground hover:text-foreground">
        <GripVertical className="h-4 w-4 mx-auto" />
      </TableCell>
      {children}
    </TableRow>
  );
}