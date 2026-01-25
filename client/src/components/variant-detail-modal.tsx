import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import type { HoodieVariant, InventoryWithVariant } from "@shared/schema";
import { SIZES } from "@shared/schema";

interface VariantDetailModalProps {
  variant: HoodieVariant | null;
  inventory: InventoryWithVariant[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function VariantDetailModal({
  variant,
  inventory,
  open,
  onOpenChange,
}: VariantDetailModalProps) {
  if (!variant) return null;

  const variantInventory = inventory.filter(
    (inv) => inv.hoodieVariantId === variant.id
  );

  const totalStock = variantInventory.reduce(
    (sum, inv) => sum + inv.quantityInStock,
    0
  );

  const embroideredCount = variantInventory
    .filter((inv) => inv.hoodieVariant.isEmbroidered)
    .reduce((sum, inv) => sum + inv.quantityInStock, 0);

  const nonEmbroideredCount = totalStock - embroideredCount;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-testid="variant-detail-modal">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div
              className="h-4 w-4 rounded-full border"
              style={{ backgroundColor: variant.color }}
            />
            {variant.name}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Total in stock</span>
            <span className="font-semibold">{totalStock} units</span>
          </div>

          <Separator />

          <div>
            <h4 className="text-sm font-medium mb-3">Stock by Size</h4>
            <div className="grid grid-cols-3 gap-2">
              {SIZES.map((size) => {
                const sizeStock = variantInventory.find(
                  (inv) => inv.size === size
                );
                return (
                  <div
                    key={size}
                    className="flex items-center justify-between p-2 rounded-md bg-muted"
                    data-testid={`stock-size-${size.toLowerCase()}`}
                  >
                    <Badge variant="outline" className="font-mono">
                      {size}
                    </Badge>
                    <span className="font-medium">
                      {sizeStock?.quantityInStock || 0}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <h4 className="text-sm font-medium">Embroidery Breakdown</h4>
            <div className="flex gap-4">
              <div className="flex-1 p-3 rounded-md bg-muted text-center">
                <div className="text-lg font-semibold">{embroideredCount}</div>
                <div className="text-xs text-muted-foreground">Embroidered</div>
              </div>
              <div className="flex-1 p-3 rounded-md bg-muted text-center">
                <div className="text-lg font-semibold">{nonEmbroideredCount}</div>
                <div className="text-xs text-muted-foreground">Plain</div>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
