import { useEffect, useMemo, useState } from "react";
import type { TFunction } from "i18next";
import { Trans, useTranslation } from "react-i18next";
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
import { useLanguage } from "@/hooks/useLanguage";
import { useSeo } from "@/hooks/useSeo";
import { CHECKOUT_FEE_CENTS } from "@/lib/checkout-fee";
import { notifyOrdersChanged } from "@/lib/events";
import { getErrorMessage } from "@/lib/format";
import { itemName } from "@/lib/localize";
import { successFeedback } from "@/lib/native";
import { formatPhoneNumber } from "@/lib/phone";
import { supabase } from "@/lib/supabase";
import { getUserName, getUserPhone } from "@/lib/user";
import { nameField, phoneField } from "@/lib/validation";
import { Price } from "@/components/ui/price";

const createCheckoutSchema = (t: TFunction<"translation", undefined>) =>
  z.object({
    customer_name: nameField(t),
    customer_phone: phoneField(t),
    customer_address: z
      .string()
      .trim()
      .max(500, t("checkout.addressTooLong"))
      .optional()
      .or(z.literal("")),
  });

type CheckoutValues = z.infer<ReturnType<typeof createCheckoutSchema>>;

export function Checkout() {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { user, profile, profileLoading, updateProfile } = useAuth();
  const { lines, subtotalCents, loading, refresh } = useCart();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [editingContact, setEditingContact] = useState(false);
  const [location, setLocation] = useState<SelectedLocation | null>(null);

  const schema = useMemo(() => createCheckoutSchema(t), [t]);

  useSeo({
    title: t("checkout.seoTitle"),
    description: t("checkout.seoDescription"),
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
      if (!orderId) throw new Error(t("checkout.orderCreateFailed"));

      notifyOrdersChanged();

      if (customerName !== accountName || customerPhone !== accountPhone) {
        void updateProfile({ name: customerName, phone: customerPhone }).catch(
          (error: unknown) => {
            toast.error(
              t("checkout.detailsSaveFailed", {
                error: getErrorMessage(error, t("common.error")),
              }),
            );
          },
        );
      }

      await refresh();
      void successFeedback();
      toast.success(t("checkout.orderPlaced"));
      navigate(`/order/${orderId}`, { replace: true });
    } catch (error) {
      const message = getErrorMessage(error, t("common.error"));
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

  const placeOrderButton = (
    <>
      <Button
        type="submit"
        size="lg"
        className="w-full"
        form="checkout-form"
        disabled={submitting || profileLoading}
      >
        {submitting ? <Spinner /> : <Lock />}
        {submitting ? (
          t("checkout.placingOrder")
        ) : (
          <>
            <span>{t("checkout.placeOrder")} · </span>
            <Price cents={totalCents} />
          </>
        )}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        <Trans
          i18nKey="checkout.includesFee"
          components={{ fee: <Price cents={CHECKOUT_FEE_CENTS} /> }}
        />
      </p>
    </>
  );

  if (!loading && lines.length === 0) {
    return (
      <EmptyState
        icon={ShoppingCart}
        title={t("checkout.emptyTitle")}
        description={t("checkout.emptyDescription")}
        action={
          <Button asChild>
            <Link to="/">
              <ShoppingBag />
              {t("checkout.browseItems")}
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
          <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" />
          {t("checkout.backToCart")}
        </Link>
        <div className="mt-3 flex items-center gap-2 py-1">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <ShoppingCart className="h-5 w-5" />
          </span>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {t("checkout.title")}
          </h1>
        </div>
        <p className="text-sm text-muted-foreground">
          {t("checkout.intro")}
        </p>
      </div>

      {submitError ? (
        <Alert variant="error" title={t("checkout.notPlaced")}>
          <p>{submitError}</p>
        </Alert>
      ) : null}

      {/* minmax(0, 1fr) stops long content from stretching the column and
          pushing the order summary out of view. */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <form
          id="checkout-form"
          onSubmit={handleSubmit(onSubmit)}
          className="flex min-w-0 flex-col gap-6"
        >
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>{t("checkout.contactDetails")}</CardTitle>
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
                    <Label htmlFor="customer_name">
                      {t("checkout.fullName")}
                    </Label>
                    <Input
                      id="customer_name"
                      autoComplete="name"
                      placeholder={t("checkout.fullNamePlaceholder")}
                      {...register("customer_name")}
                    />
                    {errors.customer_name ? (
                      <p className="text-sm text-destructive">
                        {errors.customer_name.message}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="customer_phone">
                      {t("checkout.phoneNumber")}
                    </Label>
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
                    {t("checkout.saveDetails")}
                  </p>

                  {editingContact && hasSavedContact ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="self-start"
                      onClick={cancelContactEdit}
                    >
                      {t("checkout.cancelChanges")}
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
                            {t("checkout.name")}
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
                        {t("checkout.edit")}
                      </Button>
                    </div>
                    <div className="mt-3 flex min-w-0 items-start gap-3 border-t pt-3">
                      <Phone className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-muted-foreground">
                          {t("checkout.phone")}
                        </p>
                        <p className="truncate text-sm font-semibold">
                          {formatPhoneNumber(accountPhone)}
                        </p>
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t("checkout.usingSaved")}
                  </p>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>{t("checkout.delivery")}</CardTitle>
            </CardHeader>
            <CardContent className="flex min-w-0 flex-col gap-4">
              <LocationPicker value={location} onChange={setLocation} />

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="customer_address">
                  {t("checkout.addressLabel")}{" "}
                  <span className="font-normal text-muted-foreground">
                    ({t("common.optional")})
                  </span>
                </Label>
                <Textarea
                  id="customer_address"
                  autoComplete="street-address"
                  placeholder={t("checkout.addressPlaceholder")}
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

          <div className="flex flex-col gap-2 lg:hidden">
            {placeOrderButton}
          </div>
        </form>

        <div className="flex flex-col gap-4 lg:self-start">
          <OrderSummary
            lines={lines.map((line) => ({
              id: line.id,
              name: line.item
                ? itemName(line.item, language)
                : t("checkout.unavailableItem"),
              quantity: line.quantity,
              priceCents: line.item?.price_cents ?? 0,
            }))}
            subtotalCents={subtotalCents}
            totalCents={totalCents}
            extraRows={[
              {
                label: t("cart.subtotal"),
                value: <Price cents={subtotalCents} />,
              },
              {
                label: t("checkout.deliveryFee"),
                value: <Price cents={CHECKOUT_FEE_CENTS} />,
              },
            ]}
          />
          <div className="hidden flex-col gap-2 lg:flex">
            {placeOrderButton}
          </div>
        </div>
      </div>
    </div>
  );
}
