import { useQuery } from "@tanstack/react-query";
import { Package } from "lucide-react";
import { InventoryTable } from "@/components/inventory-table";
import type { InventoryWithVariant, HoodieVariant } from "@shared/schema";

export default function Inventory() {
  const { data: inventory, isLoading: inventoryLoading } = useQuery<InventoryWithVariant[]>({
    queryKey: ["/api/inventory"],
  });

  const { data: variants, isLoading: variantsLoading } = useQuery<HoodieVariant[]>({
    queryKey: ["/api/hoodie-variants"],
  });

  const isLoading = inventoryLoading || variantsLoading;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <Package className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold tracking-tight">Inventory</h1>
        </div>
        <p className="text-muted-foreground">
          Manage your hoodie stock levels by color, size, and embroidery type
        </p>
      </div>

      <InventoryTable
        inventory={inventory || []}
        variants={variants || []}
        isLoading={isLoading}
      />
    </div>
  );
}
