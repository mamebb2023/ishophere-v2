import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowLeft,
  Lock,
  Pencil,
  Phone,
  ShoppingBag,
  ShoppingCart,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/EmptyState";
import {
  getGoogleMapsUrl,
  LocationPicker,
  type SelectedLocation,
} from "@/components/shop/LocationPicker";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PhoneInput } from "@/components/ui/phone-input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { OrderSummary } from "@/components/shop/OrderSummary";
import { useAuth } from "@/hooks/useAuth";
import { useCart } from "@/hooks/useCart";
import { useSeo } from "@/hooks/useSeo";
import { CHECKOUT_FEE_CENTS, CHECKOUT_FEE_LABEL } from "@/lib/checkout-fee";
import { notifyOrdersChanged } from "@/lib/events";
import { getErrorMessage } from "@/lib/format";
import { successFeedback } from "@/lib/native";
import { formatPhoneNumber } from "@/lib/phone";
import { supabase } from "@/lib/supabase";
import { getUserName, getUserPhone } from "@/lib/user";
import { nameField, phoneField } from "@/lib/validation";
import { Price } from "@/components/ui/price";

const schema = z.object({
  customer_name: nameField,
  customer_phone: phoneField,
  customer_address: z
    .string()
    .trim()
    .max(500, "Address is too long")
    .optional()
    .or(z.literal("")),
});

type CheckoutValues = z.infer<typeof schema>;

export function Checkout() {
  const { user, profile, profileLoading, updateProfile } = useAuth();
  const { lines, subtotalCents, loading, refresh } = useCart();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [editingContact, setEditingContact] = useState(false);
  const [location, setLocation] = useState<SelectedLocation | null>(null);

  useSeo({
    title: "Checkout",
    description:
      "Confirm your contact and delivery details, then place your Tofik Store order.",
    path: "/checkout",
    noIndex: true,
  });

  const accountName = getUserName(user, profile);
  const accountPhone = getUserPhone(user, profile);
  const hasSavedContact = Boolean(accountName && accountPhone);
  const showContactFields = !hasSavedContact || editingContact;
  const totalCents = subtotalCents + CHECKOUT_FEE_CENTS;

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<CheckoutValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      customer_name: "",
      customer_phone: "",
      customer_address: "",
    },
  });

  // Fill checkout from the account as soon as the profile is available.
  useEffect(() => {
    if (profileLoading) return;

    if (!getValues("customer_name") && accountName) {
      setValue("customer_name", accountName, { shouldValidate: false });
    }
    if (!getValues("customer_phone") && accountPhone) {
      setValue("customer_phone", accountPhone, { shouldValidate: false });
    }
  }, [profileLoading, accountName, accountPhone, getValues, setValue]);

  function buildDeliveryAddress(
    selected: SelectedLocation | null,
    note?: string,
  ): string | null {
    const trimmedNote = note?.trim() ?? "";
    if (!selected) return trimmedNote || null;

    const mapUrl = getGoogleMapsUrl(selected.lat, selected.lng);
    const suffix = trimmedNote
      ? `\n${mapUrl}\n\n${trimmedNote}`
      : `\n${mapUrl}`;
    const maxLabelLength = Math.max(0, 500 - suffix.length);
    const label =
      selected.label.length > maxLabelLength
        ? `${selected.label.slice(0, Math.max(0, maxLabelLength - 1))}…`
        : selected.label;

    const combined = `${label}${suffix}`.trim();
    return combined.slice(0, 500) || null;
  }

  async function onSubmit(values: CheckoutValues) {
    setSubmitting(true);
    setSubmitError(null);

    const customerName = values.customer_name.trim();
    const customerPhone = values.customer_phone.trim();

    try {
      const { data, error } = await supabase.rpc("place_order", {
        p_customer_name: customerName,
        p_customer_phone: customerPhone,
        p_customer_address: buildDeliveryAddress(
          location,
          values.customer_address,
        ),
        p_apply_checkout_fee: true,
      });

      if (error) throw error;
      const orderId = typeof data === "string" ? data : null;
      if (!orderId) throw new Error("The order could not be created.");

      notifyOrdersChanged();

      if (customerName !== accountName || customerPhone !== accountPhone) {
        void updateProfile({ name: customerName, phone: customerPhone }).catch(
          (error: unknown) => {
            toast.error(
              `Order placed, but your account details could not be saved: ${getErrorMessage(error)}`,
            );
          },
        );
      }

      await refresh();
      void successFeedback();
      toast.success("Order placed");
      navigate(`/order/${orderId}`, { replace: true });
    } catch (error) {
      const message = getErrorMessage(error);
      setSubmitError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  function cancelContactEdit() {
    setEditingContact(false);
    setValue("customer_name", accountName);
    setValue("customer_phone", accountPhone);
  }

  if (!loading && lines.length === 0) {
    return (
      <EmptyState
        icon={ShoppingCart}
        title="Nothing to check out"
        description="Your cart is empty. Add items before placing an order."
        action={
          <Button asChild>
            <Link to="/">
              <ShoppingBag />
              Browse items
            </Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto">
      <div>
        <Link
          to="/cart"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to cart
        </Link>
        <div className="mt-3 flex items-center gap-2 py-1">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <ShoppingCart className="h-5 w-5" />
          </span>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Checkout
          </h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Add your contact details so the shop can confirm your order.
        </p>
      </div>

      {submitError ? (
        <Alert variant="error" title="Order not placed">
          <p>{submitError}</p>
        </Alert>
      ) : null}

      {/* minmax(0, 1fr) stops long content from stretching the column and
          pushing the order summary out of view. */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <form
          id="checkout-form"
          onSubmit={handleSubmit(onSubmit)}
          className="flex min-w-0 flex-col gap-6"
        >
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>Contact details</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {profileLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-14 w-full" />
                  <Skeleton className="h-14 w-full" />
                </div>
              ) : showContactFields ? (
                <>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="customer_name">Full name</Label>
                    <Input
                      id="customer_name"
                      autoComplete="name"
                      placeholder="Jane Doe"
                      {...register("customer_name")}
                    />
                    {errors.customer_name ? (
                      <p className="text-sm text-destructive">
                        {errors.customer_name.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="customer_phone">Phone number</Label>
                    <Controller
                      control={control}
                      name="customer_phone"
                      render={({ field }) => (
                        <PhoneInput
                          id="customer_phone"
                          value={field.value}
                          onChange={field.onChange}
                          onBlur={field.onBlur}
                          invalid={Boolean(errors.customer_phone)}
                          aria-describedby={
                            errors.customer_phone
                              ? "customer-phone-error"
                              : undefined
                          }
                        />
                      )}
                    />
                    {errors.customer_phone ? (
                      <p
                        id="customer-phone-error"
                        className="text-sm text-destructive"
                      >
                        {errors.customer_phone.message}
                      </p>
                    ) : null}
                  </div>

                  <p className="rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                    We save these details to your account so next checkout is
                    quicker.
                  </p>

                  {editingContact && hasSavedContact ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="self-start"
                      onClick={cancelContactEdit}
                    >
                      Cancel changes
                    </Button>
                  ) : null}
                </>
              ) : (
                <>
                  <div className="rounded-xl border bg-muted/30 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-muted-foreground">
                            Name
                          </p>
                          <p className="truncate text-sm font-semibold">
                            {accountName}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="shrink-0"
                        onClick={() => setEditingContact(true)}
                      >
                        <Pencil />
                        Edit
                      </Button>
                    </div>
                    <div className="mt-3 flex min-w-0 items-start gap-3 border-t pt-3">
                      <Phone className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-muted-foreground">
                          Phone
                        </p>
                        <p className="truncate text-sm font-semibold">
                          {formatPhoneNumber(accountPhone)}
                        </p>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Using the contact details saved in your account.
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>Delivery</CardTitle>
            </CardHeader>
            <CardContent className="flex min-w-0 flex-col gap-4">
              <LocationPicker value={location} onChange={setLocation} />

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="customer_address">
                  Address details or pickup note{" "}
                  <span className="font-normal text-muted-foreground">
                    (optional)
                  </span>
                </Label>
                <Textarea
                  id="customer_address"
                  autoComplete="street-address"
                  placeholder="Building, floor, landmark, or pickup preference"
                  {...register("customer_address")}
                />
                {errors.customer_address ? (
                  <p className="text-sm text-destructive">
                    {errors.customer_address.message}
                  </p>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-col gap-2">
            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={submitting || profileLoading}
            >
              {submitting ? <Spinner /> : <Lock />}
              {submitting
                ? "Placing order…"
                : <><span>Place order · </span><Price cents={totalCents} /></>}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              Includes a <Price cents={CHECKOUT_FEE_CENTS} />{" "}
              {CHECKOUT_FEE_LABEL.toLowerCase()}. No payment is taken online;
              the shop will contact you to confirm.
            </p>
          </div>
        </form>

        <OrderSummary
          lines={lines.map((line) => ({
            id: line.id,
            name: line.item?.name ?? "Unavailable item",
            quantity: line.quantity,
            priceCents: line.item?.price_cents ?? 0,
          }))}
          subtotalCents={subtotalCents}
          totalCents={totalCents}
          extraRows={[
            {
              label: "Subtotal",
              value: <Price cents={subtotalCents} />,
            },
            {
              label: CHECKOUT_FEE_LABEL,
              value: <Price cents={CHECKOUT_FEE_CENTS} />,
            },
          ]}
        />
      </div>
    </div>
  );
}
