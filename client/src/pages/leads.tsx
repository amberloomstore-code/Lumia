import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import {
  Plus,
  UserPlus,
  Phone,
  MessageSquare,
  CheckCircle,
  XCircle,
  Calendar,
  Search,
  Edit2,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
import {
  createLeadFormSchema,
  type CreateLeadForm,
  type LeadWithDetails,
  type Closer,
  LEAD_STATUSES,
} from "@shared/schema";

const STATUS_CONFIG = {
  new: { label: "New", color: "bg-blue-100 text-blue-700", icon: UserPlus },
  contacted: { label: "Contacted", color: "bg-yellow-100 text-yellow-700", icon: Phone },
  negotiating: { label: "Negotiating", color: "bg-purple-100 text-purple-700", icon: MessageSquare },
  won: { label: "Won", color: "bg-green-100 text-green-700", icon: CheckCircle },
  lost: { label: "Lost", color: "bg-red-100 text-red-700", icon: XCircle },
};

export default function Leads() {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<LeadWithDetails | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: leads, isLoading: leadsLoading } = useQuery<LeadWithDetails[]>({
    queryKey: ["/api/leads"],
  });

  const { data: closers } = useQuery<Closer[]>({
    queryKey: ["/api/closers"],
  });

  const form = useForm<CreateLeadForm>({
    resolver: zodResolver(createLeadFormSchema),
    defaultValues: {
      customerName: "",
      contactInfo: "",
      estimatedQuantity: undefined,
      estimatedValue: "",
      status: "new",
      notes: "",
      followUpDate: "",
      closerIds: [],
    },
  });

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
      estimatedQuantity: lead.estimatedQuantity || undefined,
      estimatedValue: lead.estimatedValue || "",
      status: lead.status,
      notes: lead.notes || "",
      followUpDate: lead.followUpDate ? format(new Date(lead.followUpDate), "yyyy-MM-dd") : "",
      closerIds: lead.leadClosers.map((lc) => lc.closerId),
    });
    setIsFormOpen(true);
  };

  const handleStatusChange = (leadId: number, newStatus: string) => {
    updateLeadMutation.mutate({ id: leadId, data: { status: newStatus as any } });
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

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="estimatedQuantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Est. Quantity</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="0"
                            placeholder="0"
                            {...field}
                            onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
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
                    name="estimatedValue"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Est. Value (QAR)</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" min="0" placeholder="0.00" {...field} data-testid="input-lead-value" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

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
                  name="followUpDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Follow-up Date (Optional)</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-lead-followup" />
                      </FormControl>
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
            const StatusIcon = statusConfig.icon;
            return (
              <Card key={lead.id} className="hover-elevate" data-testid={`lead-card-${lead.id}`}>
                <CardContent className="p-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-3">
                        <h3 className="font-semibold">{lead.customerName}</h3>
                        <Badge className={statusConfig.color}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {statusConfig.label}
                        </Badge>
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
                        {lead.estimatedValue && (
                          <span>
                            <span className="text-muted-foreground">Value: </span>
                            <span className="font-medium">{parseFloat(lead.estimatedValue).toLocaleString()} QAR</span>
                          </span>
                        )}
                        {lead.followUpDate && (
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3 text-muted-foreground" />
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
                    </div>
                    <div className="flex items-center gap-2">
                      <Select value={lead.status} onValueChange={(v) => handleStatusChange(lead.id, v)}>
                        <SelectTrigger className="w-[140px]" data-testid={`select-status-${lead.id}`}>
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
            <UserPlus className="h-12 w-12 text-muted-foreground/50 mb-4" />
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
    </div>
  );
}
