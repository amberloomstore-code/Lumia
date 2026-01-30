import { useState, useEffect, useRef } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { format } from "date-fns";
import { Plus, Trash2, CalendarIcon, Building2, Home, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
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
  FormDescription,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { cn } from "@/lib/utils";
import {
  createOrderFormSchema,
  type CreateOrderForm,
  type HoodieVariant,
  type Closer,
  type InventoryWithVariant,
  SIZES,
} from "@shared/schema";

interface OrderFormProps {
  variants: HoodieVariant[];
  closers: Closer[];
  inventory: InventoryWithVariant[];
  onSuccess: () => void;
}

export function OrderForm({
  variants,
  closers,
  inventory,
  onSuccess,
}: OrderFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<CreateOrderForm>({
    resolver: zodResolver(createOrderFormSchema),
    defaultValues: {
      title: "",
      customerName: "",
      orderDate: format(new Date(), "yyyy-MM-dd"),
      totalAmountQar: "",
      notes: "",
      manufacturerType: "in_house",
      manufacturerName: "",
      manufacturerPricePerPiece: "",
      closerIds: [],
      items: [
        {
          hoodieVariantId: variants[0]?.id || 0,
          customVariantName: "",
          size: "M",
          quantity: 1,
        },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const manufacturerType = form.watch("manufacturerType");
  const watchedItems = form.watch("items");

  const createOrderMutation = useMutation({
    mutationFn: async (data: CreateOrderForm) => {
      return apiRequest("POST", "/api/orders", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders"] });
      queryClient.invalidateQueries({ queryKey: ["/api/inventory"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({
        title: "Order created",
        description: manufacturerType === "in_house"
          ? "Order created and inventory updated."
          : "Order created successfully.",
      });
      form.reset();
      onSuccess();
    },
    onError: (error: Error) => {
      const errorMessage = error.message || "Failed to create order";
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  // Check for stock errors (only for in-house)
  const hasStockErrors = () => {
    if (manufacturerType !== "in_house") return false;

    return watchedItems.some((item) => {
      if (!item.hoodieVariantId) return false;
      const inventoryItem = inventory.find(
        (inv) =>
          inv.hoodieVariantId === item.hoodieVariantId && inv.size === item.size
      );
      const available = inventoryItem?.quantityInStock || 0;
      return item.quantity > available;
    });
  };

  const onSubmit = (data: CreateOrderForm) => {
    // Final validation for in-house orders
    if (manufacturerType === "in_house" && hasStockErrors()) {
      toast({
        title: "Insufficient Stock",
        description: "Some items exceed available inventory.",
        variant: "destructive",
      });
      return;
    }
    createOrderMutation.mutate(data);
  };

  // Track previous manufacturer type to reset items when it changes
  const prevManufacturerTypeRef = useRef(manufacturerType);

  useEffect(() => {
    // Only reset if manufacturer type actually changed (not on initial render)
    if (prevManufacturerTypeRef.current !== manufacturerType && prevManufacturerTypeRef.current !== undefined) {
      form.setValue("items", [
        {
          hoodieVariantId: manufacturerType === "in_house" ? variants[0]?.id || 0 : undefined,
          customVariantName: manufacturerType === "outside" ? "" : undefined,
          size: "M" as const,
          quantity: 1,
        },
      ]);
    }
    prevManufacturerTypeRef.current = manufacturerType;
  }, [manufacturerType, variants, form]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create New Order</CardTitle>
        <p className="text-sm text-muted-foreground mt-1">
          {manufacturerType === "in_house"
            ? "Using in-house inventory with stock validation"
            : "External manufacturing - no inventory constraints"}
        </p>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Order Title</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., Wholesale Order #42"
                        {...field}
                        data-testid="input-order-title"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="customerName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Customer Name</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., Ahmed Al-Thani"
                        {...field}
                        data-testid="input-customer-name"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="orderDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Order Date</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full md:w-[280px] pl-3 text-left font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                          data-testid="button-order-date"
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

            {/* Manufacturer Type - Critical Selection */}
            <FormField
              control={form.control}
              name="manufacturerType"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel>Manufacturer Type</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      className="grid grid-cols-2 gap-4"
                    >
                      <div className={cn(
                        "relative flex items-center space-x-3 rounded-lg border-2 p-4 cursor-pointer transition-all",
                        field.value === "in_house"
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      )}>
                        <RadioGroupItem value="in_house" id="in_house" data-testid="radio-in-house" />
                        <label htmlFor="in_house" className="flex-1 cursor-pointer">
                          <div className="flex items-center gap-2 font-medium">
                            <Home className="h-4 w-4" />
                            In-House Inventory
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            Uses existing stock with validation
                          </p>
                        </label>
                      </div>
                      <div className={cn(
                        "relative flex items-center space-x-3 rounded-lg border-2 p-4 cursor-pointer transition-all",
                        field.value === "outside"
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      )}>
                        <RadioGroupItem value="outside" id="outside" data-testid="radio-outside" />
                        <label htmlFor="outside" className="flex-1 cursor-pointer">
                          <div className="flex items-center gap-2 font-medium">
                            <Building2 className="h-4 w-4" />
                            Outside Manufacturer
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            Custom colors, no stock limits
                          </p>
                        </label>
                      </div>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Outside Manufacturer Details */}
            {manufacturerType === "outside" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 border-2 border-dashed rounded-lg bg-amber-50/50">
                <FormField
                  control={form.control}
                  name="manufacturerName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Manufacturer Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g., Al-Rayyan Textiles"
                          {...field}
                          data-testid="input-manufacturer-name"
                        />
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
                      <FormLabel>Price Per Piece (QAR) - Optional</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="0.00"
                          {...field}
                          data-testid="input-manufacturer-price"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            )}

            {/* Order Items */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium">Order Items</h4>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    append({
                      hoodieVariantId: manufacturerType === "in_house" ? variants[0]?.id || 0 : undefined,
                      customVariantName: manufacturerType === "outside" ? "" : undefined,
                      size: "M",
                      quantity: 1,
                    })
                  }
                  data-testid="button-add-item"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Item
                </Button>
              </div>

              {fields.map((field, index) => {
                const currentItem = watchedItems[index];
                const inventoryItem = manufacturerType === "in_house" && currentItem?.hoodieVariantId
                  ? inventory.find(
                      (inv) =>
                        inv.hoodieVariantId === currentItem.hoodieVariantId &&
                        inv.size === currentItem.size
                    )
                  : null;
                const available = inventoryItem?.quantityInStock || 0;
                const exceedsStock = manufacturerType === "in_house" && currentItem?.quantity > available;

                return (
                  <div
                    key={field.id}
                    className={cn(
                      "grid gap-4 p-4 border rounded-lg transition-colors",
                      manufacturerType === "in_house" ? "md:grid-cols-4" : "md:grid-cols-4",
                      exceedsStock
                        ? "bg-destructive/5 border-destructive/50"
                        : "bg-muted/30"
                    )}
                    data-testid={`order-item-${index}`}
                  >
                    {/* Variant Selection - Changes based on manufacturer type */}
                    {manufacturerType === "in_house" ? (
                      <FormField
                        control={form.control}
                        name={`items.${index}.hoodieVariantId`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Variant</FormLabel>
                            <Select
                              value={field.value?.toString()}
                              onValueChange={(value) => {
                                field.onChange(parseInt(value, 10));
                              }}
                            >
                              <FormControl>
                                <SelectTrigger data-testid={`select-variant-${index}`}>
                                  <SelectValue placeholder="Select variant" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {variants.map((variant) => (
                                  <SelectItem
                                    key={variant.id}
                                    value={variant.id.toString()}
                                  >
                                    <div className="flex items-center gap-2">
                                      <div
                                        className="h-3 w-3 rounded-full border"
                                        style={{ backgroundColor: variant.color }}
                                      />
                                      {variant.name}
                                    </div>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    ) : (
                      <FormField
                        control={form.control}
                        name={`items.${index}.customVariantName`}
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Color/Variant Name</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="e.g., Forest Green"
                                {...field}
                                data-testid={`input-custom-variant-${index}`}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

                    {/* Size */}
                    <FormField
                      control={form.control}
                      name={`items.${index}.size`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Size</FormLabel>
                          <Select value={field.value} onValueChange={field.onChange}>
                            <FormControl>
                              <SelectTrigger data-testid={`select-size-${index}`}>
                                <SelectValue placeholder="Size" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {SIZES.map((size) => (
                                <SelectItem key={size} value={size}>
                                  {size}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Quantity */}
                    <FormField
                      control={form.control}
                      name={`items.${index}.quantity`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            Quantity
                            {manufacturerType === "in_house" && (
                              <span className="text-xs text-muted-foreground ml-1">
                                ({available} available)
                              </span>
                            )}
                          </FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              min="1"
                              {...field}
                              onChange={(e) =>
                                field.onChange(parseInt(e.target.value, 10) || 1)
                              }
                              className={cn(exceedsStock && "border-destructive text-destructive")}
                              data-testid={`input-quantity-${index}`}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Remove Button */}
                    <div className="flex items-end pb-2">
                      {fields.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => remove(index)}
                          className="text-destructive"
                          data-testid={`button-remove-item-${index}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>

                    {/* Stock Warning (in-house only) */}
                    {exceedsStock && (
                      <div className="col-span-full">
                        <div className="flex items-center gap-2 text-sm text-destructive font-medium">
                          <AlertCircle className="h-4 w-4" />
                          Only {available} units available in stock
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Team Members */}
            <FormField
              control={form.control}
              name="closerIds"
              render={() => (
                <FormItem>
                  <FormLabel>Team Members (Closers)</FormLabel>
                  <div className="flex flex-wrap gap-3">
                    {closers.map((closer) => (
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
                                    field.onChange(
                                      field.value.filter((id) => id !== closer.id)
                                    );
                                  }
                                }}
                                data-testid={`checkbox-closer-${closer.name.toLowerCase()}`}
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

            {/* Amount and Notes */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="totalAmountQar"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Total Amount (QAR)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        {...field}
                        data-testid="input-total-amount"
                      />
                    </FormControl>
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
                      <Textarea
                        placeholder="Any additional notes..."
                        className="resize-none"
                        {...field}
                        data-testid="textarea-notes"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              className="w-full"
              disabled={createOrderMutation.isPending || (manufacturerType === "in_house" && hasStockErrors())}
              data-testid="button-submit-order"
            >
              {createOrderMutation.isPending
                ? "Creating..."
                : manufacturerType === "in_house" && hasStockErrors()
                ? "Insufficient Stock"
                : "Create Order"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
