import { useState } from "react";
import { format } from "date-fns";
import { ChevronDown, ChevronRight, Package } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import type { OrderWithDetails } from "@shared/schema";

interface OrdersListProps {
  orders: OrderWithDetails[];
  isLoading: boolean;
}

export function OrdersList({ orders, isLoading }: OrdersListProps) {
  const [expandedOrders, setExpandedOrders] = useState<Set<number>>(new Set());

  const toggleExpanded = (orderId: number) => {
    setExpandedOrders((prev) => {
      const next = new Set(prev);
      if (next.has(orderId)) {
        next.delete(orderId);
      } else {
        next.add(orderId);
      }
      return next;
    });
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent Orders</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-6 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Orders</CardTitle>
      </CardHeader>
      <CardContent>
        {orders.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Package className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>No orders yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map((order) => {
              const isExpanded = expandedOrders.has(order.id);
              const totalItems = order.orderItems.reduce(
                (sum, item) => sum + item.quantity,
                0
              );

              return (
                <Collapsible
                  key={order.id}
                  open={isExpanded}
                  onOpenChange={() => toggleExpanded(order.id)}
                >
                  <div
                    className="border rounded-md hover-elevate"
                    data-testid={`order-card-${order.id}`}
                  >
                    <CollapsibleTrigger asChild>
                      <Button
                        variant="ghost"
                        className="w-full p-4 h-auto justify-between"
                        data-testid={`order-toggle-${order.id}`}
                      >
                        <div className="flex flex-col items-start gap-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold">{order.title}</span>
                            <Badge variant="secondary" className="text-xs">
                              {totalItems} items
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 text-sm text-muted-foreground">
                            <span>
                              {format(new Date(order.orderDate), "MMM d, yyyy")}
                            </span>
                            <span className="font-medium text-foreground">
                              {parseFloat(order.totalAmountQar).toLocaleString()} QAR
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {order.orderClosers.map((oc) => (
                              <Badge
                                key={oc.id}
                                variant="outline"
                                className="text-xs"
                              >
                                {oc.closer.name}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4 shrink-0" />
                        ) : (
                          <ChevronRight className="h-4 w-4 shrink-0" />
                        )}
                      </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <div className="px-4 pb-4 space-y-3 border-t pt-3">
                        <h4 className="text-sm font-medium">Order Items</h4>
                        <div className="space-y-2">
                          {order.orderItems.map((item) => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between p-2 bg-muted/50 rounded-md text-sm"
                              data-testid={`order-item-detail-${item.id}`}
                            >
                              <div className="flex items-center gap-2">
                                <div
                                  className="h-3 w-3 rounded-full border"
                                  style={{
                                    backgroundColor: item.hoodieVariant.color,
                                  }}
                                />
                                <span>{item.hoodieVariant.name}</span>
                                <Badge variant="outline" className="text-xs font-mono">
                                  {item.size}
                                </Badge>
                                {item.isEmbroidered && (
                                  <Badge className="text-xs">Embroidered</Badge>
                                )}
                              </div>
                              <span className="font-medium">x{item.quantity}</span>
                            </div>
                          ))}
                        </div>
                        {order.notes && (
                          <div className="text-sm">
                            <span className="text-muted-foreground">Notes: </span>
                            {order.notes}
                          </div>
                        )}
                      </div>
                    </CollapsibleContent>
                  </div>
                </Collapsible>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
