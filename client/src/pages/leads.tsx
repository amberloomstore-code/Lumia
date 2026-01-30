import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import {
  Plus,
  MessageSquare,
  ShoppingCart,
  Package,
  Search,
  Edit2,
  CalendarIcon,
  Building2,
  Home,
  CheckCircle,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import { AuditInfo } from "@/components/audit-info";
import {
  createLeadFormSchema,
  type CreateLeadForm,
  type LeadWithDetails,
  type Closer,
  type HoodieVariant,
  type InventoryWithVariant,
  LEAD_STATUSES,
  SIZES,
} from "@shared/schema";

const STATUS_CONFIG = {
  talking: { label: "Talking", color: "bg-blue-100 text-blue-700", icon: MessageSquare },
  purchase_order: { label: "Purchase Order", color: "bg-purple-100 text-purple-700", icon: ShoppingCart },
  fulfilling: { label: "Fulfilling", color: "text-[#160B0A] bg-[#F4E9DF]", icon: Package },
};

export default function Leads() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<LeadWithDetails | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [fulfillDialogOpen, setFulfillDialogOpen] = useState(false);
  const [leadToFulfill, setLeadToFulfill] = useState<LeadWithDetails | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: leads, isLoading: leadsLoading } = useQuery<LeadWithDetails[]>({
    queryKey: ["/api/leads"],
  });

  const { data: closers } = useQuery<Closer[]>({
    queryKey: ["/api/closers"],
  });

  const { data: variants } = useQuery<HoodieVariant[]>({
    queryKey: ["/api/hoodie-variants"],
  });

  const { data: inventory } = useQuery<InventoryWithVariant[]>({
    queryKey: ["/api/inventory"],
  });

  const form = useForm<CreateLeadForm>({
    resolver: zodResolver(createLeadFormSchema),
    defaultValues: {
      customerName: "",
      contactInfo: "",
      estimatedQuantity: 1,
      status: "talking",
      notes: "",
      followUpDate: format(new Date(), "yyyy-MM-dd"),
      manufacturerType: "in_house",
      manufacturerName: "",
      manufacturerPricePerPiece: "",
      closerIds: [],
    },
  });

  const manufacturerType = form.watch("manufacturerType");

  const createLeadMutation = useMutation({
    mutationFn: async (data: CreateLeadForm) => {
      return apiRequest("POST", "/api/leads", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({
        title: "Lead created",
        description: "The lead has been added successfully.",
      });
      form.reset();
      setIsFormOpen(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create lead",
        variant: "destructive",
      });
    },
  });

  const updateLeadMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<CreateLeadForm> }) => {
      return apiRequest("PATCH", `/api/leads/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({
        title: "Lead updated",
        description: "The lead has been updated successfully.",
      });
      setEditingLead(null);
      form.reset();
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update lead",
        variant: "destructive",
      });
    },
  });

  const fulfillLeadMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("POST", "/api/orders", data);
    },
    onSuccess: async () => {
      if (leadToFulfill) {
        await apiRequest("PATCH", `/api/leads/${leadToFulfill.id}`, { status: "fulfilled" });
      }
      queryClient.invalidateQueries({ queryKey: ["/api/leads"] });
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({
        title: "Lead fulfilled",
        description: "The order has been created and the lead has been completed.",
      });
      setFulfillDialogOpen(false);
      setLeadToFulfill(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to fulfill lead",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: CreateLeadForm) => {
    if (editingLead) {
      updateLeadMutation.mutate({ id: editingLead.id, data });
    } else {
      createLeadMutation.mutate(data);
    }
  };

  const handleEdit = (lead: LeadWithDetails) => {
    setEditingLead(lead);
    form.reset({
      customerName: lead.customerName,
      contactInfo: lead.contactInfo || "",
      estimatedQuantity: lead.estimatedQuantity || 1,
      status: lead.status,
      notes: lead.notes || "",
      followUpDate: lead.followUpDate ? format(new Date(lead.followUpDate), "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd"),
      manufacturerType: (lead as any).manufacturerType || "in_house",
      manufacturerName: (lead as any).manufacturerName || "",
      manufacturerPricePerPiece: (lead as any).manufacturerPricePerPiece || "",
      closerIds: lead.leadClosers.map((lc) => lc.closerId),
    });
    setIsFormOpen(true);
  };

  const handleStatusChange = (leadId: number, newStatus: string) => {
    updateLeadMutation.mutate({ id: leadId, data: { status: newStatus as any } });
  };

  const handleFulfillClick = (lead: LeadWithDetails) => {
    setLeadToFulfill(lead);
    setFulfillDialogOpen(true);
  };

  const [fulfillFormItems, setFulfillFormItems] = useState<{ hoodieVariantId: number; size: string; quantity: number; isEmbroidered: boolean }[]>([
    { hoodieVariantId: 0, size: "M", quantity: 1, isEmbroidered: false }
  ]);

  const handleFulfillSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadToFulfill || !variants?.length) return;

    const formData = new FormData(e.target as HTMLFormElement);
    const totalAmount = formData.get("totalAmount") as string;
    const notes = formData.get("notes") as string;

    const items = fulfillFormItems.map((item, i) => ({
      hoodieVariantId: item.hoodieVariantId || variants[0]?.id,
      size: item.size,
      quantity: item.quantity,
      isEmbroidered: item.isEmbroidered,
    }));

    fulfillLeadMutation.mutate({
      title: `Order from Lead: ${leadToFulfill.customerName}`,
      customerName: leadToFulfill.customerName,
      orderDate: format(new Date(), "yyyy-MM-dd"),
      totalAmountQar: totalAmount,
      notes: notes || leadToFulfill.notes,
      manufacturerType: (leadToFulfill as any).manufacturerType || "in_house",
      manufacturerName: (leadToFulfill as any).manufacturerName,
      manufacturerPricePerPiece: (leadToFulfill as any).manufacturerPricePerPiece,
      closerIds: leadToFulfill.leadClosers.map((lc) => lc.closerId),
      items,
    });
  };

  const filteredLeads = leads?.filter((lead) => {
    const matchesSearch =
      searchQuery === "" ||
      lead.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.contactInfo?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.notes?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || lead.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleOpenChange = (open: boolean) => {
    setIsFormOpen(open);
    if (!open) {
      setEditingLead(null);
      form.reset();
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Leads</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Track and manage potential customers
          </p>
        </div>
        <Dialog open={isFormOpen} onOpenChange={handleOpenChange}>
          <DialogTrigger asChild>
            <Button className="gap-2" data-testid="button-add-lead">
              <Plus className="h-4 w-4" />
              Add Lead
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingLead ? "Edit Lead" : "Add New Lead"}</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="customerName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Customer Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Ahmed Al-Thani" {...field} data-testid="input-lead-customer" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="contactInfo"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Info (Phone/Email)</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., +974 5555 5555" {...field} data-testid="input-lead-contact" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="estimatedQuantity"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Estimated Quantity</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min="1"
                          placeholder="10"
                          {...field}
                          onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : 1)}
                          value={field.value || ""}
                          data-testid="input-lead-quantity"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="followUpDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Follow-up Date</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              className={cn(
                                "w-full pl-3 text-left font-normal",
                                !field.value && "text-muted-foreground"
                              )}
                              data-testid="button-lead-date"
                            >
                              {field.value ? (
                                format(new Date(field.value), "PPP")
                              ) : (
                                <span>Pick a date</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value ? new Date(field.value) : undefined}
                            onSelect={(date) =>
                              field.onChange(date ? format(date, "yyyy-MM-dd") : "")
                            }
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="manufacturerType"
                  render={({ field }) => (
                    <FormItem className="space-y-3">
                      <FormLabel>Manufacturer</FormLabel>
                      <FormControl>
                        <RadioGroup
                          onValueChange={field.onChange}
                          value={field.value}
                          className="flex gap-4"
                        >
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="in_house" id="lead_in_house" data-testid="radio-lead-in-house" />
                            <label htmlFor="lead_in_house" className="flex items-center gap-1.5 text-sm cursor-pointer">
                              <Home className="h-4 w-4" />
                              In-House
                            </label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="outside" id="lead_outside" data-testid="radio-lead-outside" />
                            <label htmlFor="lead_outside" className="flex items-center gap-1.5 text-sm cursor-pointer">
                              <Building2 className="h-4 w-4" />
                              Outside Manufacturer
                            </label>
                          </div>
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {manufacturerType === "outside" && (
                  <div className="grid grid-cols-2 gap-4 p-3 border rounded-md bg-muted/30">
                    <FormField
                      control={form.control}
                      name="manufacturerName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Manufacturer Name</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g., Al-Rayyan Textiles" {...field} data-testid="input-lead-manufacturer" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="manufacturerPricePerPiece"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Price/Piece (QAR)</FormLabel>
                          <FormControl>
                            <Input type="number" step="0.01" min="0" placeholder="0.00" {...field} data-testid="input-lead-manufacturer-price" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Status</FormLabel>
                      <Select value={field.value} onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger data-testid="select-lead-status">
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {LEAD_STATUSES.map((status) => (
                            <SelectItem key={status} value={status}>
                              {STATUS_CONFIG[status].label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="closerIds"
                  render={() => (
                    <FormItem>
                      <FormLabel>Assigned Team Members</FormLabel>
                      <div className="flex flex-wrap gap-3">
                        {closers?.map((closer) => (
                          <FormField
                            key={closer.id}
                            control={form.control}
                            name="closerIds"
                            render={({ field }) => (
                              <FormItem className="flex items-center gap-2">
                                <FormControl>
                                  <Checkbox
                                    checked={field.value.includes(closer.id)}
                                    onCheckedChange={(checked) => {
                                      if (checked) {
                                        field.onChange([...field.value, closer.id]);
                                      } else {
                                        field.onChange(field.value.filter((id) => id !== closer.id));
                                      }
                                    }}
                                    data-testid={`checkbox-lead-closer-${closer.name.toLowerCase()}`}
                                  />
                                </FormControl>
                                <FormLabel className="!mt-0 font-normal cursor-pointer">
                                  {closer.name}
                                </FormLabel>
                              </FormItem>
                            )}
                          />
                        ))}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes (Optional)</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Any additional notes..." className="resize-none" {...field} data-testid="textarea-lead-notes" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  className="w-full"
                  disabled={createLeadMutation.isPending || updateLeadMutation.isPending}
                  data-testid="button-submit-lead"
                >
                  {createLeadMutation.isPending || updateLeadMutation.isPending
                    ? "Saving..."
                    : editingLead
                    ? "Update Lead"
                    : "Add Lead"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by customer name, contact, or notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
            data-testid="input-search-leads"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]" data-testid="select-filter-status">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {LEAD_STATUSES.map((status) => (
              <SelectItem key={status} value={status}>
                {STATUS_CONFIG[status].label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {leadsLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      ) : filteredLeads && filteredLeads.length > 0 ? (
        <div className="space-y-4">
          {filteredLeads.map((lead) => {
            const statusConfig = STATUS_CONFIG[lead.status as keyof typeof STATUS_CONFIG];
            const StatusIcon = statusConfig?.icon || MessageSquare;
            const isFulfilling = lead.status === "fulfilling";
            return (
              <Card key={lead.id} className="hover-elevate" data-testid={`lead-card-${lead.id}`}>
                <CardContent className="p-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-3">
                        <h3 className="font-semibold">{lead.customerName}</h3>
                        {statusConfig && (
                          <Badge className={statusConfig.color}>
                            <StatusIcon className="h-3 w-3 mr-1" />
                            {statusConfig.label}
                          </Badge>
                        )}
                        {(lead as any).manufacturerType === "outside" && (
                          <Badge variant="outline" className="text-xs gap-1">
                            <Building2 className="h-3 w-3" />
                            External
                          </Badge>
                        )}
                      </div>
                      {lead.contactInfo && (
                        <p className="text-sm text-muted-foreground">{lead.contactInfo}</p>
                      )}
                      <div className="flex flex-wrap gap-4 text-sm">
                        {lead.estimatedQuantity && (
                          <span>
                            <span className="text-muted-foreground">Qty: </span>
                            <span className="font-medium">{lead.estimatedQuantity}</span>
                          </span>
                        )}
                        {lead.followUpDate && (
                          <span className="flex items-center gap-1">
                            <CalendarIcon className="h-3 w-3 text-muted-foreground" />
                            <span className="text-muted-foreground">Follow-up: </span>
                            <span className="font-medium">{format(new Date(lead.followUpDate), "MMM d, yyyy")}</span>
                          </span>
                        )}
                      </div>
                      {lead.notes && (
                        <p className="text-sm text-muted-foreground line-clamp-2">{lead.notes}</p>
                      )}
                      {lead.leadClosers.length > 0 && (
                        <div className="flex gap-1">
                          {lead.leadClosers.map((lc) => (
                            <Badge key={lc.id} variant="outline" className="text-xs">
                              {lc.closer.name}
                            </Badge>
                          ))}
                        </div>
                      )}
                      {(lead.updatedAt || lead.lastEditedBy) && (
                        <AuditInfo
                          updatedAt={lead.updatedAt}
                          lastEditedBy={lead.lastEditedBy}
                          variant="compact"
                          className="mt-2 pt-2 border-t"
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Select value={lead.status} onValueChange={(v) => handleStatusChange(lead.id, v)}>
                        <SelectTrigger className="w-[150px]" data-testid={`select-status-${lead.id}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {LEAD_STATUSES.map((status) => (
                            <SelectItem key={status} value={status}>
                              {STATUS_CONFIG[status].label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {isFulfilling && (
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleFulfillClick(lead)}
                          className="gap-1"
                          data-testid={`button-fulfill-${lead.id}`}
                        >
                          <CheckCircle className="h-4 w-4" />
                          Fulfilled
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(lead)}
                        data-testid={`button-edit-${lead.id}`}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <MessageSquare className="h-12 w-12 text-muted-foreground/50 mb-4" />
            <h3 className="text-lg font-medium mb-1">No leads yet</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {searchQuery || statusFilter !== "all"
                ? "No leads match your search criteria"
                : "Start tracking potential customers by adding your first lead"}
            </p>
            {!searchQuery && statusFilter === "all" && (
              <Button onClick={() => setIsFormOpen(true)} data-testid="button-add-first-lead">
                <Plus className="h-4 w-4 mr-2" />
                Add Lead
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      <Dialog open={fulfillDialogOpen} onOpenChange={setFulfillDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Fulfill Lead: {leadToFulfill?.customerName}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleFulfillSubmit} className="space-y-4">
            <div className="text-sm text-muted-foreground">
              This will create an order and complete the lead.
            </div>

            <div className="space-y-3">
              <label className="text-sm font-medium">Order Items</label>
              {fulfillFormItems.map((item, index) => (
                <div key={index} className="grid grid-cols-4 gap-2 p-3 border rounded-md bg-muted/30">
                  <div>
                    <label className="text-xs text-muted-foreground">Variant</label>
                    <Select
                      value={item.hoodieVariantId?.toString() || variants?.[0]?.id?.toString()}
                      onValueChange={(v) => {
                        const updated = [...fulfillFormItems];
                        updated[index].hoodieVariantId = parseInt(v);
                        setFulfillFormItems(updated);
                      }}
                    >
                      <SelectTrigger className="h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {variants?.map((v) => (
                          <SelectItem key={v.id} value={v.id.toString()}>
                            {v.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Size</label>
                    <Select
                      value={item.size}
                      onValueChange={(v) => {
                        const updated = [...fulfillFormItems];
                        updated[index].size = v;
                        setFulfillFormItems(updated);
                      }}
                    >
                      <SelectTrigger className="h-9">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {SIZES.map((s) => (
                          <SelectItem key={s} value={s}>{s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground">Qty</label>
                    <Input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) => {
                        const updated = [...fulfillFormItems];
                        updated[index].quantity = parseInt(e.target.value) || 1;
                        setFulfillFormItems(updated);
                      }}
                      className="h-9"
                    />
                  </div>
                  <div className="flex items-end gap-2">
                    <div className="flex items-center gap-1">
                      <Checkbox
                        checked={item.isEmbroidered}
                        onCheckedChange={(c) => {
                          const updated = [...fulfillFormItems];
                          updated[index].isEmbroidered = c === true;
                          setFulfillFormItems(updated);
                        }}
                      />
                      <span className="text-xs">Emb.</span>
                    </div>
                    {fulfillFormItems.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setFulfillFormItems(fulfillFormItems.filter((_, i) => i !== index));
                        }}
                      >
                        X
                      </Button>
                    )}
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setFulfillFormItems([
                    ...fulfillFormItems,
                    { hoodieVariantId: variants?.[0]?.id || 0, size: "M", quantity: 1, isEmbroidered: false }
                  ]);
                }}
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Item
              </Button>
            </div>

            <div>
              <label className="text-sm font-medium">Total Amount (QAR)</label>
              <Input type="number" step="0.01" min="0" name="totalAmount" placeholder="0.00" required />
            </div>

            <div>
              <label className="text-sm font-medium">Notes (Optional)</label>
              <Textarea name="notes" placeholder="Any additional notes..." className="resize-none" defaultValue={leadToFulfill?.notes || ""} />
            </div>

            <Button type="submit" className="w-full" disabled={fulfillLeadMutation.isPending}>
              {fulfillLeadMutation.isPending ? "Creating Order..." : "Create Order & Complete Lead"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
