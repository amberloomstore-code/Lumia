import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Package,
  ShoppingCart,
  DollarSign,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { MetricCard } from "@/components/metric-card";
import { VariantDetailModal } from "@/components/variant-detail-modal";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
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
}

const CHART_COLORS = [
  "hsl(28, 85%, 55%)",
  "hsl(200, 70%, 50%)",
  "hsl(150, 60%, 45%)",
  "hsl(280, 65%, 60%)",
  "hsl(340, 75%, 55%)",
  "hsl(45, 80%, 50%)",
];

const PIE_COLORS = ["hsl(28, 85%, 55%)", "hsl(200, 70%, 50%)"];

export default function Dashboard() {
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

  const embroideredData = dashboardData
    ? [
        { name: "Embroidered", value: dashboardData.embroideredStock },
        { name: "Plain", value: dashboardData.nonEmbroideredStock },
      ]
    : [];

  const inventoryChartData = dashboardData?.inventoryByVariant.map((item) => ({
    name: item.variantName,
    XS: item.sizeBreakdown["XS"] || 0,
    S: item.sizeBreakdown["S"] || 0,
    M: item.sizeBreakdown["M"] || 0,
    L: item.sizeBreakdown["L"] || 0,
    XL: item.sizeBreakdown["XL"] || 0,
    XXL: item.sizeBreakdown["XXL"] || 0,
  }));

  const closerChartData = dashboardData?.closerStats.map((stat) => ({
    name: stat.closerName,
    Revenue: stat.totalRevenue,
    Hoodies: stat.totalHoodies,
  }));

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of your inventory and sales performance
        </p>
      </div>

      <div className="flex items-center gap-4">
        <span className="text-sm font-medium text-muted-foreground">Time Period:</span>
        <Tabs value={timePeriod} onValueChange={(v) => setTimePeriod(v as "30" | "180" | "365")}>
          <TabsList>
            <TabsTrigger value="30" data-testid="tab-30days">30 Days</TabsTrigger>
            <TabsTrigger value="180" data-testid="tab-6months">6 Months</TabsTrigger>
            <TabsTrigger value="365" data-testid="tab-12months">12 Months</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Stock"
          value={dashboardData?.totalStock || 0}
          subtitle="All hoodies in inventory"
          icon={Package}
          isLoading={dashboardLoading}
          testId="metric-total-stock"
        />
        <MetricCard
          title="Embroidered"
          value={dashboardData?.embroideredStock || 0}
          subtitle={`${dashboardData?.nonEmbroideredStock || 0} plain pieces`}
          icon={Sparkles}
          isLoading={dashboardLoading}
          testId="metric-embroidered"
        />
        <MetricCard
          title="Orders Fulfilled"
          value={getOrders()}
          subtitle={`In the last ${timePeriod === "30" ? "30 days" : timePeriod === "180" ? "6 months" : "12 months"}`}
          icon={ShoppingCart}
          isLoading={dashboardLoading}
          testId="metric-orders"
        />
        <MetricCard
          title="Revenue"
          value={`${getRevenue().toLocaleString()} QAR`}
          subtitle={`In the last ${timePeriod === "30" ? "30 days" : timePeriod === "180" ? "6 months" : "12 months"}`}
          icon={DollarSign}
          isLoading={dashboardLoading}
          testId="metric-revenue"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Inventory by Color & Size
            </CardTitle>
          </CardHeader>
          <CardContent>
            {dashboardLoading ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={inventoryChartData}
                  onClick={(data) => {
                    if (data?.activeLabel) {
                      handleVariantClick(data.activeLabel);
                    }
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                    tickLine={{ stroke: "hsl(var(--border))" }}
                  />
                  <YAxis
                    tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                    tickLine={{ stroke: "hsl(var(--border))" }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--popover))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                  <Legend />
                  <Bar dataKey="XS" stackId="a" fill={CHART_COLORS[0]} />
                  <Bar dataKey="S" stackId="a" fill={CHART_COLORS[1]} />
                  <Bar dataKey="M" stackId="a" fill={CHART_COLORS[2]} />
                  <Bar dataKey="L" stackId="a" fill={CHART_COLORS[3]} />
                  <Bar dataKey="XL" stackId="a" fill={CHART_COLORS[4]} />
                  <Bar dataKey="XXL" stackId="a" fill={CHART_COLORS[5]} />
                </BarChart>
              </ResponsiveContainer>
            )}
            <p className="text-xs text-muted-foreground text-center mt-2">
              Click on a bar to view detailed stock for that color
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              Embroidered vs Plain
            </CardTitle>
          </CardHeader>
          <CardContent>
            {dashboardLoading ? (
              <Skeleton className="h-[250px] w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={embroideredData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ name, percent }) =>
                      `${name} (${(percent * 100).toFixed(0)}%)`
                    }
                    labelLine={false}
                  >
                    {embroideredData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={PIE_COLORS[index % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--popover))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Closer Performance
          </CardTitle>
        </CardHeader>
        <CardContent>
          {dashboardLoading ? (
            <Skeleton className="h-[300px] w-full" />
          ) : closerChartData && closerChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={closerChartData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  type="number"
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={80}
                  tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--popover))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                  formatter={(value: number, name: string) => [
                    name === "Revenue" ? `${value.toLocaleString()} QAR` : value,
                    name,
                  ]}
                />
                <Legend />
                <Bar dataKey="Revenue" fill={CHART_COLORS[0]} />
                <Bar dataKey="Hoodies" fill={CHART_COLORS[1]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[300px] flex items-center justify-center text-muted-foreground">
              No order data available yet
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
