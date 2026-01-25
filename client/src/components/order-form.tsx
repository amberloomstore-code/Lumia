import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { format } from "date-fns";
import { Plus, Trash2, CalendarIcon, Building2, Home } from "lucide-react";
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
  const [stockErrors, setStockErrors] = useState<Record<number, string>>({});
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
          size: "M",
          quantity: 1,
          isEmbroidered: false,
        },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const manufacturerType = form.watch("manufacturerType");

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
        description: "The order has been created and inventory updated.",
      });
      form.reset();
      onSuccess();
    },
    onError: (error: Error) => {
      const errorMessage = error.message || "Failed to create order";
      if (errorMessage.includes("Not enough stock")) {
        toast({
          title: "Insufficient stock",
          description: errorMessage,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Error",
          description: errorMessage,
          variant: "destructive",
        });
      }
    },
  });

  const validateStock = (items: CreateOrderForm["items"]) => {
    const errors: Record<number, string> = {};
    
    items.forEach((item, index) => {
      const inventoryItem = inventory.find(
        (inv) =>
          inv.hoodieVariantId === item.hoodieVariantId && inv.size === item.size
      );
      const available = inventoryItem?.quantityInStock || 0;
      
      if (item.quantity > available) {
        const variant = variants.find((v) => v.id === item.hoodieVariantId);
        errors[index] = `Not enough stock for ${variant?.name}, size ${item.size}. Available: ${available}, requested: ${item.quantity}`;
      }
    });
    
    setStockErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const onSubmit = (data: CreateOrderForm) => {
    if (!validateStock(data.items)) {
      return;
    }
    createOrderMutation.mutate(data);
  };

  const handleVariantChange = (index: number, variantId: number) => {
    const variant = variants.find((v) => v.id === variantId);
    if (variant) {
      form.setValue(`items.${index}.isEmbroidered`, variant.isEmbroidered);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create New Order</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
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

            <FormField
              control={form.control}
              name="manufacturerType"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel>Manufacturer</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                      className="flex gap-4"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="in_house" id="in_house" data-testid="radio-in-house" />
                        <label htmlFor="in_house" className="flex items-center gap-1.5 text-sm cursor-pointer">
                          <Home className="h-4 w-4" />
                          In-House
                        </label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="outside" id="outside" data-testid="radio-outside" />
                        <label htmlFor="outside" className="flex items-center gap-1.5 text-sm cursor-pointer">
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
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 border rounded-md bg-muted/30">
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

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium">Order Items</h4>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    append({
                      hoodieVariantId: variants[0]?.id || 0,
                      size: "M",
                      quantity: 1,
                      isEmbroidered: false,
                    })
                  }
                  data-testid="button-add-item"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Item
                </Button>
              </div>

              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="grid grid-cols-1 md:grid-cols-5 gap-4 p-4 border rounded-md bg-muted/30"
                  data-testid={`order-item-${index}`}
                >
                  <FormField
                    control={form.control}
                    name={`items.${index}.hoodieVariantId`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Variant</FormLabel>
                        <Select
                          value={field.value?.toString()}
                          onValueChange={(value) => {
                            const variantId = parseInt(value, 10);
                            field.onChange(variantId);
                            handleVariantChange(index, variantId);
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

                  <FormField
                    control={form.control}
                    name={`items.${index}.quantity`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Quantity</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="1"
                            {...field}
                            onChange={(e) =>
                              field.onChange(parseInt(e.target.value, 10) || 1)
                            }
                            data-testid={`input-quantity-${index}`}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name={`items.${index}.isEmbroidered`}
                    render={({ field }) => (
                      <FormItem className="flex flex-col justify-end pb-2">
                        <div className="flex items-center gap-2">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid={`checkbox-embroidered-${index}`}
                            />
                          </FormControl>
                          <FormLabel className="!mt-0 font-normal">
                            Embroidered
                          </FormLabel>
                        </div>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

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

                  {stockErrors[index] && (
                    <div className="col-span-full">
                      <p className="text-sm text-destructive">{stockErrors[index]}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>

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

            <Button
              type="submit"
              className="w-full"
              disabled={createOrderMutation.isPending}
              data-testid="button-submit-order"
            >
              {createOrderMutation.isPending ? "Creating..." : "Create Order"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
