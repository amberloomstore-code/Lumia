import { useState } from "react";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Check, X, Pencil } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { InventoryWithVariant, HoodieVariant } from "@shared/schema";
import { SIZES } from "@shared/schema";
import { AuditInfo } from "@/components/audit-info";

interface InventoryTableProps {
  inventory: InventoryWithVariant[];
  variants: HoodieVariant[];
  isLoading: boolean;
}

export function InventoryTable({
  inventory,
  variants,
  isLoading,
}: InventoryTableProps) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValue, setEditValue] = useState<string>("");
  const [filterVariant, setFilterVariant] = useState<string>("all");
  const [filterEmbroidered, setFilterEmbroidered] = useState<string>("all");
  const [filterSize, setFilterSize] = useState<string>("all");

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const updateMutation = useMutation({
    mutationFn: async ({ id, quantity }: { id: number; quantity: number }) => {
      return apiRequest("PATCH", `/api/inventory/${id}`, {
        quantityInStock: quantity,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({
        title: "Stock updated",
        description: "Inventory quantity has been updated successfully.",
      });
      setEditingId(null);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update inventory. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleEdit = (id: number, currentValue: number) => {
    setEditingId(id);
    setEditValue(currentValue.toString());
  };

  const handleSave = (id: number) => {
    const quantity = parseInt(editValue, 10);
    if (isNaN(quantity) || quantity < 0) {
      toast({
        title: "Invalid quantity",
        description: "Please enter a valid non-negative number.",
        variant: "destructive",
      });
      return;
    }
    updateMutation.mutate({ id, quantity });
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditValue("");
  };

  const filteredInventory = inventory.filter((item) => {
    if (filterVariant !== "all" && item.hoodieVariantId.toString() !== filterVariant) {
      return false;
    }
    if (filterEmbroidered !== "all") {
      const isEmbroidered = filterEmbroidered === "yes";
      if (item.hoodieVariant.isEmbroidered !== isEmbroidered) return false;
    }
    if (filterSize !== "all" && item.size !== filterSize) {
      return false;
    }
    return true;
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex gap-4">
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-10 w-40" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4">
        <Select value={filterVariant} onValueChange={setFilterVariant}>
          <SelectTrigger className="w-[180px]" data-testid="filter-variant">
            <SelectValue placeholder="Filter by color" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Colors</SelectItem>
            {variants.map((variant) => (
              <SelectItem key={variant.id} value={variant.id.toString()}>
                {variant.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filterEmbroidered} onValueChange={setFilterEmbroidered}>
          <SelectTrigger className="w-[180px]" data-testid="filter-embroidered">
            <SelectValue placeholder="Embroidered" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="yes">Embroidered</SelectItem>
            <SelectItem value="no">Plain</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filterSize} onValueChange={setFilterSize}>
          <SelectTrigger className="w-[120px]" data-testid="filter-size">
            <SelectValue placeholder="Size" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sizes</SelectItem>
            {SIZES.map((size) => (
              <SelectItem key={size} value={size}>
                {size}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Color / Variant</TableHead>
              <TableHead>Embroidered</TableHead>
              <TableHead>Size</TableHead>
              <TableHead className="text-right">Quantity</TableHead>
              <TableHead>Last Updated</TableHead>
              <TableHead className="w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredInventory.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                  No inventory items found
                </TableCell>
              </TableRow>
            ) : (
              filteredInventory.map((item) => (
                <TableRow key={item.id} data-testid={`inventory-row-${item.id}`}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div
                        className="h-3 w-3 rounded-full border"
                        style={{ backgroundColor: item.hoodieVariant.color }}
                      />
                      <span className="font-medium">{item.hoodieVariant.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {item.hoodieVariant.isEmbroidered ? (
                      <Badge variant="default" className="text-xs">Yes</Badge>
                    ) : (
                      <Badge variant="secondary" className="text-xs">No</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-mono">
                      {item.size}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {editingId === item.id ? (
                      <Input
                        type="number"
                        min="0"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        className="w-20 ml-auto text-right"
                        data-testid={`edit-quantity-input-${item.id}`}
                        autoFocus
                      />
                    ) : (
                      <span
                        className={
                          item.quantityInStock === 0
                            ? "text-destructive font-medium"
                            : item.quantityInStock < 5
                            ? "text-amber-600 font-medium"
                            : ""
                        }
                      >
                        {item.quantityInStock}
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <AuditInfo
                      updatedAt={item.updatedAt}
                      lastEditedBy={item.lastEditedBy}
                      variant="compact"
                    />
                  </TableCell>
                  <TableCell>
                    {editingId === item.id ? (
                      <div className="flex gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleSave(item.id)}
                          disabled={updateMutation.isPending}
                          data-testid={`save-quantity-${item.id}`}
                        >
                          <Check className="h-4 w-4 text-green-600" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={handleCancel}
                          data-testid={`cancel-edit-${item.id}`}
                        >
                          <X className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      </div>
                    ) : (
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleEdit(item.id, item.quantityInStock)}
                        data-testid={`edit-quantity-${item.id}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
