import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import {
  Package,
  ShoppingCart,
  DollarSign,
  TrendingUp,
  Plus,
  Users,
  Award,
  Target,
  UserPlus,
  MessageSquare,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { MetricCard } from "@/components/metric-card";
import { VariantDetailModal } from "@/components/variant-detail-modal";
import { cn } from "@/lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { HoodieVariant, InventoryWithVariant } from "@shared/schema";

interface DashboardMetrics {
  totalStock: number;
  embroideredStock: number;
  nonEmbroideredStock: number;
  orders30Days: number;
  orders6Months: number;
  orders12Months: number;
  revenue30Days: number;
  revenue6Months: number;
  revenue12Months: number;
  inventoryByVariant: {
    variantId: number;
    variantName: string;
    color: string;
    sizeBreakdown: Record<string, number>;
    total: number;
  }[];
  closerStats: {
    closerId: number;
    closerName: string;
    totalRevenue: number;
    totalHoodies: number;
    orderCount: number;
  }[];
  leadStats: {
    total: number;
    talking: number;
    purchaseOrder: number;
    fulfilling: number;
  };
}

const INVENTORY_COLORS = {
  XS: "#3B82F6",
  S: "#10B981",
  M: "#160B0A",
  L: "#EF4444",
  XL: "#8B5CF6",
  XXL: "#EC4899",
};

const TEAM_COLORS = ["#160B0A", "#10B981", "#3B82F6", "#8B5CF6"];

export default function Dashboard() {
  const [, navigate] = useLocation();
  const [selectedVariant, setSelectedVariant] = useState<HoodieVariant | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [timePeriod, setTimePeriod] = useState<"30" | "180" | "365">("30");

  const { data: dashboardData, isLoading: dashboardLoading } = useQuery<DashboardMetrics>({
    queryKey: ["/api/dashboard"],
  });

  const { data: variants } = useQuery<HoodieVariant[]>({
    queryKey: ["/api/hoodie-variants"],
  });

  const { data: inventory } = useQuery<InventoryWithVariant[]>({
    queryKey: ["/api/inventory"],
  });

  const handleVariantClick = (variantName: string) => {
    const variant = variants?.find((v) => v.name === variantName);
    if (variant) {
      setSelectedVariant(variant);
      setModalOpen(true);
    }
  };

  const getRevenue = () => {
    if (!dashboardData) return 0;
    switch (timePeriod) {
      case "30":
        return dashboardData.revenue30Days;
      case "180":
        return dashboardData.revenue6Months;
      case "365":
        return dashboardData.revenue12Months;
    }
  };

  const getOrders = () => {
    if (!dashboardData) return 0;
    switch (timePeriod) {
      case "30":
        return dashboardData.orders30Days;
      case "180":
        return dashboardData.orders6Months;
      case "365":
        return dashboardData.orders12Months;
    }
  };

  // Stock Liability calculation
  // Embroidered: 92 QAR per piece, Non-embroidered: 62.5 QAR per piece
  const getStockLiability = () => {
    if (!dashboardData) return 0;
    const embroideredValue = dashboardData.embroideredStock * 92;
    const nonEmbroideredValue = dashboardData.nonEmbroideredStock * 62.5;
    return embroideredValue + nonEmbroideredValue;
  };

  const inventoryChartData = dashboardData?.inventoryByVariant.map((item) => {
    // Shorten variant names: "Mocha Mousse Embroidered" -> "Mocha Mousse"
    const displayName = item.variantName.replace(/ Embroidered$/i, '').replace(/ Classic$/i, '');
    return {
      name: displayName,
      fullName: item.variantName, // Keep full name for click handling
      XS: item.sizeBreakdown["XS"] || 0,
      S: item.sizeBreakdown["S"] || 0,
      M: item.sizeBreakdown["M"] || 0,
      L: item.sizeBreakdown["L"] || 0,
      XL: item.sizeBreakdown["XL"] || 0,
      XXL: item.sizeBreakdown["XXL"] || 0,
      total: item.total,
    };
  });

  const teamStats = dashboardData?.closerStats || [];
  const topPerformer = teamStats.length > 0 
    ? teamStats.reduce((prev, current) => prev.totalRevenue > current.totalRevenue ? prev : current)
    : null;
  const totalTeamRevenue = teamStats.reduce((sum, s) => sum + s.totalRevenue, 0);
  const totalTeamHoodies = teamStats.reduce((sum, s) => sum + s.totalHoodies, 0);

  const leadStats = dashboardData?.leadStats;

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Amber Loom inventory & performance overview
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline"
            onClick={() => navigate("/leads")} 
            className="gap-2"
            data-testid="button-new-lead"
          >
            <UserPlus className="h-4 w-4" />
            Add Lead
          </Button>
          <Button 
            onClick={() => navigate("/orders")} 
            className="gap-2"
            data-testid="button-new-order"
          >
            <Plus className="h-4 w-4" />
            New Order
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className="text-sm font-medium text-muted-foreground">Period:</span>
        <Tabs value={timePeriod} onValueChange={(v) => setTimePeriod(v as "30" | "180" | "365")}>
          <TabsList className="h-8">
            <TabsTrigger value="30" className="text-xs px-3" data-testid="tab-30days">30 Days</TabsTrigger>
            <TabsTrigger value="180" className="text-xs px-3" data-testid="tab-6months">6 Months</TabsTrigger>
            <TabsTrigger value="365" className="text-xs px-3" data-testid="tab-12months">12 Months</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Stock"
          value={dashboardData?.totalStock || 0}
          subtitle="Units available"
          icon={Package}
          isLoading={dashboardLoading}
          testId="metric-total-stock"
        />
        <MetricCard
          title="Orders"
          value={getOrders()}
          subtitle={timePeriod === "30" ? "Last 30 days" : timePeriod === "180" ? "Last 6 months" : "Last 12 months"}
          icon={ShoppingCart}
          isLoading={dashboardLoading}
          testId="metric-orders"
        />
        <MetricCard
          title="Revenue"
          value={`${getRevenue().toLocaleString()} QAR`}
          subtitle={timePeriod === "30" ? "Last 30 days" : timePeriod === "180" ? "Last 6 months" : "Last 12 months"}
          icon={DollarSign}
          isLoading={dashboardLoading}
          testId="metric-revenue"
        />
        <MetricCard
          title="Stock Liability"
          value={`${getStockLiability().toLocaleString()} QAR`}
          subtitle="Total inventory value"
          icon={TrendingUp}
          isLoading={dashboardLoading}
          testId="metric-stock-liability"
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card className="xl:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-medium flex items-center gap-2">
              <Package className="h-4 w-4 text-muted-foreground" />
              Inventory by Color & Size
            </CardTitle>
          </CardHeader>
          <CardContent>
            {dashboardLoading ? (
              <Skeleton className="h-[280px] w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart
                  data={inventoryChartData}
                  onClick={(data) => {
                    if (data?.activePayload?.[0]?.payload?.fullName) {
                      handleVariantClick(data.activePayload[0].payload.fullName);
                    }
                  }}
                  margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                    tickLine={false}
                    axisLine={{ stroke: "hsl(var(--border))" }}
                  />
                  <YAxis
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "6px",
                      fontSize: "12px",
                    }}
                    cursor={{ fill: "hsl(var(--muted))", opacity: 0.3 }}
                  />
                  <Legend 
                    wrapperStyle={{ fontSize: "11px", paddingTop: "10px" }}
                    iconType="square"
                    iconSize={8}
                  />
                  <Bar dataKey="XS" stackId="a" fill={INVENTORY_COLORS.XS} radius={[0, 0, 0, 0]} />
                  <Bar dataKey="S" stackId="a" fill={INVENTORY_COLORS.S} />
                  <Bar dataKey="M" stackId="a" fill={INVENTORY_COLORS.M} />
                  <Bar dataKey="L" stackId="a" fill={INVENTORY_COLORS.L} />
                  <Bar dataKey="XL" stackId="a" fill={INVENTORY_COLORS.XL} />
                  <Bar dataKey="XXL" stackId="a" fill={INVENTORY_COLORS.XXL} radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
            <p className="text-xs text-muted-foreground text-center mt-1">
              Click a bar to view detailed breakdown
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-medium flex items-center gap-2">
              <Users className="h-4 w-4 text-muted-foreground" />
              Team Performance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {dashboardLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : teamStats.length > 0 ? (
              <>
                {topPerformer && (
                  <div className="flex items-center gap-3 p-3 rounded-lg bg-blue-50 border border-blue-100">
                    <div className="h-9 w-9 rounded-full bg-blue-100 flex items-center justify-center">
                      <Award className="h-4 w-4 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium truncate">{topPerformer.closerName}</span>
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 bg-blue-100 text-blue-700">Top</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {topPerformer.totalRevenue.toLocaleString()} QAR · {topPerformer.totalHoodies} hoodies
                      </p>
                    </div>
                  </div>
                )}
                
                <div className="space-y-2.5">
                  {teamStats.map((stat, idx) => {
                    const revenuePercent = totalTeamRevenue > 0 
                      ? (stat.totalRevenue / totalTeamRevenue) * 100 
                      : 0;
                    return (
                      <div key={stat.closerId} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium">{stat.closerName}</span>
                          <span className="text-muted-foreground tabular-nums">
                            {stat.totalRevenue.toLocaleString()} QAR
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                            <div 
                              className="h-full rounded-full transition-all duration-500"
                              style={{ 
                                width: `${revenuePercent}%`,
                                backgroundColor: TEAM_COLORS[idx % TEAM_COLORS.length]
                              }}
                            />
                          </div>
                          <span className="text-xs text-muted-foreground w-12 text-right tabular-nums">
                            {stat.totalHoodies} pcs
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-3 border-t grid grid-cols-2 gap-3">
                  <div className="text-center p-2 rounded-lg bg-muted/50">
                    <div className="text-lg font-semibold tabular-nums">{totalTeamHoodies}</div>
                    <div className="text-xs text-muted-foreground">Total Sold</div>
                  </div>
                  <div className="text-center p-2 rounded-lg bg-muted/50">
                    <div className="text-lg font-semibold tabular-nums">{teamStats.reduce((s, t) => s + t.orderCount, 0)}</div>
                    <div className="text-xs text-muted-foreground">Orders</div>
                  </div>
                </div>
              </>
            ) : (
              <div className="h-[200px] flex flex-col items-center justify-center text-center">
                <Target className="h-8 w-8 text-muted-foreground/50 mb-2" />
                <p className="text-sm text-muted-foreground">No sales data yet</p>
                <p className="text-xs text-muted-foreground mt-1">Create orders to see team performance</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-medium flex items-center gap-2">
            <Package className="h-4 w-4 text-muted-foreground" />
            Detailed Stock Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          {dashboardLoading ? (
            <Skeleton className="h-[400px] w-full" />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 px-3 font-medium text-muted-foreground">Variant</th>
                    <th className="text-center py-2 px-2 font-medium text-muted-foreground">XS</th>
                    <th className="text-center py-2 px-2 font-medium text-muted-foreground">S</th>
                    <th className="text-center py-2 px-2 font-medium text-muted-foreground">M</th>
                    <th className="text-center py-2 px-2 font-medium text-muted-foreground">L</th>
                    <th className="text-center py-2 px-2 font-medium text-muted-foreground">XL</th>
                    <th className="text-center py-2 px-2 font-medium text-muted-foreground">XXL</th>
                    <th className="text-right py-2 px-3 font-medium text-muted-foreground">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboardData?.inventoryByVariant.map((variant, idx) => (
                    <tr
                      key={variant.variantId}
                      className={cn(
                        "border-b hover:bg-muted/50 cursor-pointer transition-colors",
                        idx % 2 === 0 && "bg-muted/20"
                      )}
                      onClick={() => handleVariantClick(variant.variantName)}
                    >
                      <td className="py-3 px-3 font-medium">
                        <div className="flex items-center gap-2">
                          <div
                            className="h-3 w-3 rounded-full border flex-shrink-0"
                            style={{ backgroundColor: variant.color }}
                          />
                          <span className="truncate">{variant.variantName}</span>
                        </div>
                      </td>
                      {Object.entries(variant.sizeBreakdown).map(([size, qty]) => (
                        <td key={size} className="text-center py-3 px-2 tabular-nums">
                          <span className={cn(
                            "font-medium",
                            qty === 0 ? "text-destructive" : qty < 5 ? "text-amber-600" : ""
                          )}>
                            {qty}
                          </span>
                        </td>
                      ))}
                      <td className="text-right py-3 px-3 font-semibold tabular-nums">
                        {variant.total}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 font-semibold bg-muted/30">
                    <td className="py-3 px-3">Total</td>
                    <td className="text-center py-3 px-2 tabular-nums">
                      {dashboardData?.inventoryByVariant.reduce((sum, v) => sum + (v.sizeBreakdown["XS"] || 0), 0)}
                    </td>
                    <td className="text-center py-3 px-2 tabular-nums">
                      {dashboardData?.inventoryByVariant.reduce((sum, v) => sum + (v.sizeBreakdown["S"] || 0), 0)}
                    </td>
                    <td className="text-center py-3 px-2 tabular-nums">
                      {dashboardData?.inventoryByVariant.reduce((sum, v) => sum + (v.sizeBreakdown["M"] || 0), 0)}
                    </td>
                    <td className="text-center py-3 px-2 tabular-nums">
                      {dashboardData?.inventoryByVariant.reduce((sum, v) => sum + (v.sizeBreakdown["L"] || 0), 0)}
                    </td>
                    <td className="text-center py-3 px-2 tabular-nums">
                      {dashboardData?.inventoryByVariant.reduce((sum, v) => sum + (v.sizeBreakdown["XL"] || 0), 0)}
                    </td>
                    <td className="text-center py-3 px-2 tabular-nums">
                      {dashboardData?.inventoryByVariant.reduce((sum, v) => sum + (v.sizeBreakdown["XXL"] || 0), 0)}
                    </td>
                    <td className="text-right py-3 px-3 tabular-nums">
                      {dashboardData?.totalStock}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <VariantDetailModal
        variant={selectedVariant}
        inventory={inventory || []}
        open={modalOpen}
        onOpenChange={setModalOpen}
      />
    </div>
  );
}
