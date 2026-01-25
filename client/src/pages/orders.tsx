import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ShoppingCart, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { OrderForm } from "@/components/order-form";
import { OrdersList } from "@/components/orders-list";
import type {
  HoodieVariant,
  Closer,
  InventoryWithVariant,
  OrderWithDetails,
} from "@shared/schema";

export default function Orders() {
  const [activeTab, setActiveTab] = useState("list");

  const { data: variants } = useQuery<HoodieVariant[]>({
    queryKey: ["/api/hoodie-variants"],
  });

  const { data: closers } = useQuery<Closer[]>({
    queryKey: ["/api/closers"],
  });

  const { data: inventory } = useQuery<InventoryWithVariant[]>({
    queryKey: ["/api/inventory"],
  });

  const { data: orders, isLoading: ordersLoading } = useQuery<OrderWithDetails[]>({
    queryKey: ["/api/orders"],
  });

  const handleOrderSuccess = () => {
    setActiveTab("list");
  };

  const hasRequiredData = variants && variants.length > 0 && closers && closers.length > 0;

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-6 w-6 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight">Orders</h1>
          </div>
          <p className="text-muted-foreground">
            Create new orders and view order history
          </p>
        </div>
        {activeTab === "list" && (
          <Button
            onClick={() => setActiveTab("new")}
            data-testid="button-new-order"
          >
            <Plus className="h-4 w-4 mr-2" />
            New Order
          </Button>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="list" data-testid="tab-orders-list">
            Order History
          </TabsTrigger>
          <TabsTrigger value="new" data-testid="tab-new-order">
            New Order
          </TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="mt-6">
          <OrdersList orders={orders || []} isLoading={ordersLoading} />
        </TabsContent>

        <TabsContent value="new" className="mt-6">
          {hasRequiredData ? (
            <OrderForm
              variants={variants}
              closers={closers}
              inventory={inventory || []}
              onSuccess={handleOrderSuccess}
            />
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              Loading form data...
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
