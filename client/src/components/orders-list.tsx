import { useState, useMemo } from "react";
import { format } from "date-fns";
import { ChevronDown, ChevronRight, Package, Search, ArrowUpDown, Building2, Home } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import type { OrderWithDetails } from "@shared/schema";
import { AuditInfo } from "@/components/audit-info";

interface OrdersListProps {
  orders: OrderWithDetails[];
  isLoading: boolean;
}

type SortOption = "date-desc" | "date-asc" | "amount-desc" | "amount-asc" | "customer-asc" | "customer-desc";

export function OrdersList({ orders, isLoading }: OrdersListProps) {
  const [expandedOrders, setExpandedOrders] = useState<Set<number>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("date-desc");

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

  const filteredAndSortedOrders = useMemo(() => {
    let result = [...orders];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter((order) =>
        order.title.toLowerCase().includes(query) ||
        order.customerName?.toLowerCase().includes(query) ||
        order.notes?.toLowerCase().includes(query) ||
        order.orderClosers.some((oc) => oc.closer.name.toLowerCase().includes(query)) ||
        order.orderItems.some((item) => item.hoodieVariant?.name.toLowerCase().includes(query)) ||
        order.manufacturerName?.toLowerCase().includes(query)
      );
    }

    result.sort((a, b) => {
      switch (sortBy) {
        case "date-desc":
          return new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime();
        case "date-asc":
          return new Date(a.orderDate).getTime() - new Date(b.orderDate).getTime();
        case "amount-desc":
          return parseFloat(b.totalAmountQar) - parseFloat(a.totalAmountQar);
        case "amount-asc":
          return parseFloat(a.totalAmountQar) - parseFloat(b.totalAmountQar);
        case "customer-asc":
          return (a.customerName || "").localeCompare(b.customerName || "");
        case "customer-desc":
          return (b.customerName || "").localeCompare(a.customerName || "");
        default:
          return 0;
      }
    });

    return result;
  }, [orders, searchQuery, sortBy]);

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
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <CardTitle>Recent Orders</CardTitle>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search orders..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 w-full sm:w-[250px]"
                data-testid="input-search-orders"
              />
            </div>
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
              <SelectTrigger className="w-full sm:w-[180px]" data-testid="select-sort-orders">
                <ArrowUpDown className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date-desc">Newest First</SelectItem>
                <SelectItem value="date-asc">Oldest First</SelectItem>
                <SelectItem value="amount-desc">Highest Amount</SelectItem>
                <SelectItem value="amount-asc">Lowest Amount</SelectItem>
                <SelectItem value="customer-asc">Customer A-Z</SelectItem>
                <SelectItem value="customer-desc">Customer Z-A</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {filteredAndSortedOrders.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Package className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>{searchQuery ? "No orders match your search" : "No orders yet"}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredAndSortedOrders.map((order) => {
              const isExpanded = expandedOrders.has(order.id);
              const totalItems = order.orderItems.reduce(
                (sum, item) => sum + item.quantity,
                0
              );
              const isOutsideManufacturer = order.manufacturerType === "outside";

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
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold">{order.title}</span>
                            <Badge variant="secondary" className="text-xs">
                              {totalItems} items
                            </Badge>
                            {isOutsideManufacturer && (
                              <Badge variant="outline" className="text-xs gap-1">
                                <Building2 className="h-3 w-3" />
                                External
                              </Badge>
                            )}
                          </div>
                          {order.customerName && (
                            <span className="text-sm text-muted-foreground">
                              Customer: {order.customerName}
                            </span>
                          )}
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
                        {isOutsideManufacturer && order.manufacturerName && (
                          <div className="flex items-center gap-2 text-sm p-2 bg-muted/50 rounded-md">
                            <Building2 className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground">Manufacturer:</span>
                            <span className="font-medium">{order.manufacturerName}</span>
                            {order.manufacturerPricePerPiece && (
                              <span className="text-muted-foreground ml-2">
                                ({parseFloat(order.manufacturerPricePerPiece).toLocaleString()} QAR/pc)
                              </span>
                            )}
                          </div>
                        )}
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
                                    backgroundColor: item.hoodieVariant?.color || '#888',
                                  }}
                                />
                                <span>{item.hoodieVariant?.name || item.customVariantName || 'Custom'}</span>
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
                        {(order.updatedAt || order.lastEditedBy) && (
                          <AuditInfo
                            updatedAt={order.updatedAt}
                            lastEditedBy={order.lastEditedBy}
                            variant="compact"
                            className="pt-2 border-t"
                          />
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
