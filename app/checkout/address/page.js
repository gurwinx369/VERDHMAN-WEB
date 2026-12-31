"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  Plus,
  Pencil,
  Check,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  RefreshCw,
  LogOut,
  ShoppingBag,
} from "lucide-react";
import MockSignInCard from "@/components/auth/MockSignInCard";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import {
  addressService,
  validateAddressFields,
  isApprovedBathindaPincode,
} from "@/services/addressService";
import {
  FIXED_DELIVERY_CITY,
  FIXED_DELIVERY_STATE,
  APPROVED_BATHINDA_PINCODES,
} from "@/data/addresses";
import { formatPrice } from "@/lib/format";
import { shopConfig } from "@/lib/shopConfig";
import { cn } from "@/lib/cn";

const EMPTY_FORM = {
  id: null,
  fullName: "",
  mobile: "",
  houseNo: "",
  streetArea: "",
  landmark: "",
  city: FIXED_DELIVERY_CITY,
  state: FIXED_DELIVERY_STATE,
  pincode: APPROVED_BATHINDA_PINCODES[0],
};

function OrderSummaryPanel({ cart, subtotal, totalItems, savings }) {
  return (
    <div className="space-y-4">
      {cart.length === 0 ? (
        <div className="text-center py-4 space-y-2">
          <ShoppingBag size={28} className="mx-auto text-muted" aria-hidden="true" />
          <p className="text-xs text-muted">Your cart is currently empty.</p>
          <Link
            href="/shop"
            className="inline-block text-xs font-bold text-brand hover:underline"
          >
            Browse uniforms
          </Link>
        </div>
      ) : (
        <>
          <ul className="divide-y divide-line max-h-60 overflow-y-auto pr-1">
            {cart.map((item) => (
              <li
                key={`${item.id}-${item.size}`}
                className="py-2.5 flex items-start justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-ink truncate">{item.name}</p>
                  <p className="text-muted text-[11px]">
                    Size {item.size} · Qty {item.qty}
                  </p>
                </div>
                <span className="font-bold text-ink font-tabular shrink-0">
                  {formatPrice(item.price * item.qty)}
                </span>
              </li>
            ))}
          </ul>

          <div className="space-y-2 pt-3 border-t border-line text-xs">
            <div className="flex justify-between text-muted">
              <span>Items ({totalItems})</span>
              <span className="text-ink font-semibold font-tabular">
                {formatPrice(subtotal)}
              </span>
            </div>
            {savings > 0 && (
              <div className="flex justify-between text-success font-medium">
                <span>Savings</span>
                <span className="font-tabular">-{formatPrice(savings)}</span>
              </div>
            )}
            <div className="flex justify-between text-muted">
              <span>Delivery ({shopConfig.address.city})</span>
              <span className="text-ink font-medium font-tabular">
                {subtotal >= shopConfig.freeDeliveryThreshold
                  ? "FREE"
                  : formatPrice(shopConfig.deliveryCharge)}
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-line flex items-baseline justify-between">
            <span className="text-sm font-bold text-ink">Subtotal</span>
            <span className="text-lg font-bold text-ink font-tabular">
              {formatPrice(subtotal)}
            </span>
          </div>
        </>
      )}
    </div>
  );
}

export default function CheckoutAddressPage() {
  const router = useRouter();
  const { isSignedIn, authUser, signOut } = useAuth();
  const { cart, subtotal, totalItems, savings } = useCart();

  const [addresses, setAddresses] = useState([]);
  const [serviceablePincodes, setServiceablePincodes] = useState(APPROVED_BATHINDA_PINCODES);
  const [selectedId, setSelectedId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [formValues, setFormValues] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formBannerError, setFormBannerError] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  const loadAddresses = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    const res = await addressService.getAddresses();
    if (res.success && Array.isArray(res.data)) {
      setAddresses(res.data);
      const preferred = addressService.getSelectedAddressId();
      const match = res.data.find((a) => a.id === preferred) || res.data[0] || null;
      setSelectedId(match?.id || null);
      if (res.data.length === 0) {
        setShowForm(true);
      }
    } else {
      setLoadError(res.error?.message || "Could not load saved addresses.");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    addressService.getServiceablePincodes().then((res) => {
      if (!active || !res.success || !Array.isArray(res.data)) return;
      const list = res.data.map((p) => String(p.pincode));
      if (list.length > 0) setServiceablePincodes(list);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isSignedIn) return;
    let active = true;
    addressService.getAddresses().then((res) => {
      if (!active) return;
      if (res.success && Array.isArray(res.data)) {
        setAddresses(res.data);
        const preferred = addressService.getSelectedAddressId();
        const match = res.data.find((a) => a.id === preferred) || res.data[0] || null;
        setSelectedId(match?.id || null);
        if (res.data.length === 0) {
          setShowForm(true);
        }
      } else {
        setLoadError(res.error?.message || "Could not load saved addresses.");
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [isSignedIn]);

  const handleFieldChange = (field, value) => {
    setFormValues((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: "" }));
    }
    if (formBannerError) setFormBannerError("");
  };

  const handleStartAddNew = () => {
    setFormValues(EMPTY_FORM);
    setFieldErrors({});
    setFormBannerError("");
    setShowForm(true);
  };

  const handleStartEdit = (addr) => {
    setFormValues({
      id: addr.id,
      fullName: addr.fullName || "",
      mobile: addr.mobile || "",
      houseNo: addr.houseNo || "",
      streetArea: addr.streetArea || "",
      landmark: addr.landmark || "",
      city: FIXED_DELIVERY_CITY,
      state: FIXED_DELIVERY_STATE,
      pincode: addr.pincode || "",
    });
    setFieldErrors({});
    setFormBannerError("");
    setShowForm(true);
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setFormBannerError("");

    const errors = validateAddressFields(formValues);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormBannerError("Please fix the highlighted fields to continue.");
      return;
    }

    setSaving(true);
    const res = await addressService.saveAddress(formValues);
    setSaving(false);

    if (!res.success) {
      // Never lose typed values after an error
      if (res.fieldErrors) setFieldErrors(res.fieldErrors);
      setFormBannerError(
        res.error?.message || "Could not save your address. Please try again."
      );
      return;
    }

    const { address, addresses: updatedList } = res.data;
    setAddresses(updatedList);
    setSelectedId(address.id);
    addressService.setSelectedAddress(address);
    setShowForm(false);
    setFieldErrors({});
    router.push("/checkout");
  };

  const handleDeliverSelected = async () => {
    const chosen = addresses.find((a) => a.id === selectedId);
    if (!chosen) {
      setShowForm(true);
      setFormBannerError("Please select or add a Bathinda delivery address.");
      return;
    }

    setSaving(true);
    setFormBannerError("");
    const pinCheck = await addressService.checkPincode(chosen.pincode);
    setSaving(false);

    if (!pinCheck.data?.allowed) {
      setFormBannerError("Sorry, we currently deliver only in Bathinda.");
      return;
    }

    addressService.setSelectedAddress(chosen);
    router.push("/checkout");
  };

  if (!isSignedIn) {
    return (
      <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-10 py-8 md:py-14 space-y-6">
        <div className="text-center text-xs text-muted">
          {totalItems > 0 && (
            <p className="inline-flex items-center gap-1.5 px-3 py-1 rounded-pill bg-surface border border-line">
              <ShoppingBag size={13} className="text-brand" aria-hidden="true" />
              {totalItems} {totalItems === 1 ? "item" : "items"} saved in your cart (
              <span className="font-tabular font-semibold text-ink">
                {formatPrice(subtotal)}
              </span>
              )
            </p>
          )}
        </div>
        <MockSignInCard
          title="Sign in to add your delivery address"
          subtitle="Your cart stays intact while you sign in."
        />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 md:px-6 lg:px-10 py-6 md:py-10 space-y-6 bg-paper text-ink">
      {/* Top breadcrumb + demo session toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/cart"
          className="inline-flex items-center gap-2 text-xs font-semibold text-muted hover:text-ink transition"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to cart
        </Link>

        <div className="flex items-center gap-2 text-xs text-muted">
          <span>
            Signed in as <strong className="text-ink">{authUser?.name}</strong>
          </span>
          <button
            type="button"
            onClick={signOut}
            className="motion-btn inline-flex items-center gap-1 px-2.5 py-1 rounded-pill border border-line bg-surface hover:bg-tile text-ink font-semibold"
          >
            <LogOut size={12} aria-hidden="true" />
            Sign out
          </button>
        </div>
      </div>

      <div className="space-y-1">
        <h1 className="text-2xl md:text-3xl font-bold text-ink tracking-tight">
          Delivery Address
        </h1>
        <p className="text-xs sm:text-sm text-muted">
          We currently deliver inside Bathinda, Punjab only.
        </p>
      </div>

      {/* Collapsible Order Summary on phones */}
      <div className="lg:hidden bg-surface border border-line rounded-card shadow-soft overflow-hidden">
        <button
          type="button"
          onClick={() => setMobileSummaryOpen((prev) => !prev)}
          aria-expanded={mobileSummaryOpen}
          className="w-full px-4 py-3.5 flex items-center justify-between text-left"
        >
          <span className="text-sm font-bold text-ink">
            Order summary ({totalItems} {totalItems === 1 ? "item" : "items"})
          </span>
          <span className="inline-flex items-center gap-2 text-sm font-bold text-ink font-tabular">
            {formatPrice(subtotal)}
            {mobileSummaryOpen ? (
              <ChevronUp size={16} className="text-muted" aria-hidden="true" />
            ) : (
              <ChevronDown size={16} className="text-muted" aria-hidden="true" />
            )}
          </span>
        </button>

        {mobileSummaryOpen && (
          <div className="px-4 pb-4 border-t border-line pt-2">
            <OrderSummaryPanel
              cart={cart}
              subtotal={subtotal}
              totalItems={totalItems}
              savings={savings}
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8 items-start">
        {/* Left: Saved Addresses + Address Form */}
        <div className="lg:col-span-2 space-y-5">
          {loading && (
            <div
              className="space-y-3"
              role="status"
              aria-live="polite"
              aria-label="Loading saved addresses"
            >
              {[1, 2].map((n) => (
                <div
                  key={n}
                  className="bg-surface border border-line rounded-card p-5 space-y-2 animate-pulse"
                >
                  <div className="h-4 w-36 bg-tile rounded" />
                  <div className="h-3 w-full max-w-sm bg-tile rounded" />
                  <div className="h-3 w-28 bg-tile rounded" />
                </div>
              ))}
            </div>
          )}

          {!loading && loadError && (
            <div
              className="bg-surface border border-brand-line rounded-card p-8 text-center space-y-3 shadow-soft"
              role="alert"
            >
              <AlertCircle size={32} className="mx-auto text-brand" aria-hidden="true" />
              <p className="text-sm font-bold text-ink">Could not load addresses</p>
              <p className="text-xs text-muted">{loadError}</p>
              <button
                type="button"
                onClick={loadAddresses}
                className="motion-btn inline-flex items-center gap-2 px-5 py-2 rounded-btn bg-brand text-white text-xs font-bold uppercase tracking-wider hover:bg-brand-dark"
              >
                <RefreshCw size={14} aria-hidden="true" />
                Retry
              </button>
            </div>
          )}

          {!loading && !loadError && (
            <>
              {/* Saved Address Cards */}
              {addresses.length > 0 && !showForm && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-muted">
                      Saved addresses
                    </h2>
                    <button
                      type="button"
                      onClick={handleStartAddNew}
                      className="motion-btn inline-flex items-center gap-1.5 text-xs font-bold text-brand hover:text-brand-dark"
                    >
                      <Plus size={14} aria-hidden="true" />
                      Add new address
                    </button>
                  </div>

                  <div className="space-y-3" role="radiogroup" aria-label="Saved addresses">
                    {addresses.map((addr) => {
                      const isSelected = addr.id === selectedId;
                      return (
                        <div
                          key={addr.id}
                          className={cn(
                            "bg-surface border rounded-card p-4 sm:p-5 transition-colors shadow-soft",
                            isSelected
                              ? "border-brand bg-brand-tint/20"
                              : "border-line hover:border-line-strong"
                          )}
                        >
                          <div className="flex items-start gap-3">
                            <input
                              id={`addr-radio-${addr.id}`}
                              type="radio"
                              name="selectedAddress"
                              checked={isSelected}
                              onChange={() => {
                                setSelectedId(addr.id);
                                setFormBannerError("");
                              }}
                              className="mt-1 accent-brand shrink-0"
                            />
                            <label
                              htmlFor={`addr-radio-${addr.id}`}
                              className="flex-1 min-w-0 cursor-pointer space-y-1"
                            >
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-bold text-ink">
                                  {addr.fullName}
                                </span>
                                {isSelected && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-pill bg-brand text-white text-[10px] font-bold uppercase">
                                    <Check size={10} strokeWidth={3} aria-hidden="true" />
                                    Selected
                                  </span>
                                )}
                              </div>
                              <p className="text-xs sm:text-sm text-body leading-relaxed">
                                {addr.houseNo}, {addr.streetArea}
                                {addr.landmark ? `, ${addr.landmark}` : ""}
                              </p>
                              <p className="text-xs text-muted font-tabular">
                                {addr.city}, {addr.state} – {addr.pincode}
                              </p>
                              <p className="text-xs text-muted font-tabular">
                                Mobile: {addr.mobile}
                              </p>
                            </label>

                            <button
                              type="button"
                              onClick={() => handleStartEdit(addr)}
                              className="motion-btn inline-flex items-center gap-1 px-2.5 py-1.5 rounded-btn border border-line bg-surface hover:bg-tile text-xs font-semibold text-ink shrink-0"
                              aria-label={`Edit address for ${addr.fullName}`}
                            >
                              <Pencil size={12} aria-hidden="true" />
                              Edit
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {formBannerError && (
                    <p
                      className="text-xs text-brand font-semibold bg-brand-tint border border-brand-line rounded-btn px-3 py-2"
                      role="alert"
                    >
                      {formBannerError}
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleDeliverSelected}
                    className="motion-btn w-full sm:w-auto px-8 py-3 rounded-btn bg-brand hover:bg-brand-dark text-white text-xs sm:text-sm font-bold uppercase tracking-wider disabled:opacity-60 disabled:cursor-not-allowed shadow-soft"
                  >
                    {saving ? "Saving..." : "Deliver to this address"}
                  </button>
                </div>
              )}

              {/* Empty Saved Addresses Prompt when not showing form */}
              {addresses.length === 0 && !showForm && (
                <div className="bg-surface border border-line rounded-card p-8 text-center space-y-3">
                  <MapPin size={32} className="mx-auto text-muted" aria-hidden="true" />
                  <p className="text-sm font-bold text-ink">No saved addresses yet</p>
                  <button
                    type="button"
                    onClick={handleStartAddNew}
                    className="motion-btn px-5 py-2.5 rounded-btn bg-brand text-white text-xs font-bold uppercase tracking-wider hover:bg-brand-dark"
                  >
                    Add new address
                  </button>
                </div>
              )}

              {/* Add / Edit Address Form */}
              {showForm && (
                <form
                  onSubmit={handleSubmitForm}
                  noValidate
                  className="bg-surface border border-line rounded-card p-5 sm:p-6 space-y-5 shadow-soft"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
                    <h2 className="text-base sm:text-lg font-bold text-ink flex items-center gap-2">
                      <MapPin size={18} className="text-brand" aria-hidden="true" />
                      {formValues.id ? "Edit address" : "Add new address"}
                    </h2>
                    {addresses.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowForm(false);
                          setFieldErrors({});
                          setFormBannerError("");
                        }}
                        className="text-xs font-semibold text-muted hover:text-ink"
                      >
                        Cancel
                      </button>
                    )}
                  </div>

                  {formBannerError && (
                    <div
                      className="text-xs text-brand font-semibold bg-brand-tint border border-brand-line rounded-btn px-3 py-2.5 flex items-center gap-2"
                      role="alert"
                    >
                      <AlertCircle size={15} className="shrink-0" aria-hidden="true" />
                      {formBannerError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Full Name */}
                    <div className="space-y-1.5">
                      <label htmlFor="addr-fullName" className="block text-xs font-bold text-ink">
                        Full name <span className="text-brand">*</span>
                      </label>
                      <input
                        id="addr-fullName"
                        type="text"
                        autoComplete="name"
                        required
                        value={formValues.fullName}
                        onChange={(e) => handleFieldChange("fullName", e.target.value)}
                        aria-invalid={Boolean(fieldErrors.fullName)}
                        aria-describedby={fieldErrors.fullName ? "addr-fullName-err" : undefined}
                        placeholder="Parent or guardian name"
                        className="w-full rounded-btn border border-line bg-surface px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none"
                      />
                      {fieldErrors.fullName && (
                        <p id="addr-fullName-err" className="text-xs text-brand font-medium">
                          {fieldErrors.fullName}
                        </p>
                      )}
                    </div>

                    {/* Mobile Number */}
                    <div className="space-y-1.5">
                      <label htmlFor="addr-mobile" className="block text-xs font-bold text-ink">
                        Mobile number <span className="text-brand">*</span>
                      </label>
                      <input
                        id="addr-mobile"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        autoComplete="tel-national"
                        required
                        value={formValues.mobile}
                        onChange={(e) =>
                          handleFieldChange("mobile", e.target.value.replace(/\D/g, ""))
                        }
                        aria-invalid={Boolean(fieldErrors.mobile)}
                        aria-describedby={fieldErrors.mobile ? "addr-mobile-err" : undefined}
                        placeholder="10-digit mobile number"
                        className="w-full rounded-btn border border-line bg-surface px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none font-tabular"
                      />
                      {fieldErrors.mobile && (
                        <p id="addr-mobile-err" className="text-xs text-brand font-medium">
                          {fieldErrors.mobile}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* House or Flat Number */}
                  <div className="space-y-1.5">
                    <label htmlFor="addr-houseNo" className="block text-xs font-bold text-ink">
                      House or flat number <span className="text-brand">*</span>
                    </label>
                    <input
                      id="addr-houseNo"
                      type="text"
                      required
                      value={formValues.houseNo}
                      onChange={(e) => handleFieldChange("houseNo", e.target.value)}
                      aria-invalid={Boolean(fieldErrors.houseNo)}
                      aria-describedby={fieldErrors.houseNo ? "addr-houseNo-err" : undefined}
                      placeholder="e.g. H.No. 42, First Floor"
                      className="w-full rounded-btn border border-line bg-surface px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none"
                    />
                    {fieldErrors.houseNo && (
                      <p id="addr-houseNo-err" className="text-xs text-brand font-medium">
                        {fieldErrors.houseNo}
                      </p>
                    )}
                  </div>

                  {/* Street and Area */}
                  <div className="space-y-1.5">
                    <label htmlFor="addr-streetArea" className="block text-xs font-bold text-ink">
                      Street and area <span className="text-brand">*</span>
                    </label>
                    <input
                      id="addr-streetArea"
                      type="text"
                      required
                      value={formValues.streetArea}
                      onChange={(e) => handleFieldChange("streetArea", e.target.value)}
                      aria-invalid={Boolean(fieldErrors.streetArea)}
                      aria-describedby={fieldErrors.streetArea ? "addr-streetArea-err" : undefined}
                      placeholder="e.g. Model Town Phase 2"
                      className="w-full rounded-btn border border-line bg-surface px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none"
                    />
                    {fieldErrors.streetArea && (
                      <p id="addr-streetArea-err" className="text-xs text-brand font-medium">
                        {fieldErrors.streetArea}
                      </p>
                    )}
                  </div>

                  {/* Landmark (Optional) */}
                  <div className="space-y-1.5">
                    <label htmlFor="addr-landmark" className="block text-xs font-bold text-ink">
                      Landmark <span className="text-muted font-normal">(optional)</span>
                    </label>
                    <input
                      id="addr-landmark"
                      type="text"
                      value={formValues.landmark}
                      onChange={(e) => handleFieldChange("landmark", e.target.value)}
                      aria-invalid={Boolean(fieldErrors.landmark)}
                      aria-describedby={fieldErrors.landmark ? "addr-landmark-err" : undefined}
                      placeholder="e.g. Near Rose Garden"
                      className="w-full rounded-btn border border-line bg-surface px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none"
                    />
                    {fieldErrors.landmark && (
                      <p id="addr-landmark-err" className="text-xs text-brand font-medium">
                        {fieldErrors.landmark}
                      </p>
                    )}
                  </div>

                  {/* Fixed City, Fixed State, Pincode */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="addr-city" className="block text-xs font-bold text-ink">
                        City
                      </label>
                      <input
                        id="addr-city"
                        type="text"
                        value={FIXED_DELIVERY_CITY}
                        readOnly
                        className="w-full rounded-btn border border-line bg-tile px-3 py-2.5 text-sm text-muted cursor-not-allowed outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="addr-state" className="block text-xs font-bold text-ink">
                        State
                      </label>
                      <input
                        id="addr-state"
                        type="text"
                        value={FIXED_DELIVERY_STATE}
                        readOnly
                        className="w-full rounded-btn border border-line bg-tile px-3 py-2.5 text-sm text-muted cursor-not-allowed outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="addr-pincode" className="block text-xs font-bold text-ink">
                        Pincode <span className="text-brand">*</span>
                      </label>
                      <input
                        id="addr-pincode"
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        autoComplete="postal-code"
                        required
                        value={formValues.pincode}
                        onChange={(e) => {
                          const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
                          setFormValues((prev) => ({ ...prev, pincode: digits }));
                          if (digits.length === 6 && !isApprovedBathindaPincode(digits)) {
                            setFieldErrors((prev) => ({
                              ...prev,
                              pincode: "Sorry, we currently deliver only in Bathinda.",
                            }));
                          } else if (fieldErrors.pincode) {
                            setFieldErrors((prev) => ({ ...prev, pincode: "" }));
                          }
                          if (formBannerError) setFormBannerError("");
                        }}
                        aria-invalid={Boolean(fieldErrors.pincode)}
                        aria-describedby={
                          fieldErrors.pincode ? "addr-pincode-err" : "addr-pincode-suggestions"
                        }
                        placeholder="Enter 6-digit pincode"
                        className="w-full rounded-btn border border-line bg-surface px-3 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 outline-none font-tabular"
                      />
                      {fieldErrors.pincode && (
                        <p id="addr-pincode-err" className="text-xs text-brand font-medium">
                          {fieldErrors.pincode}
                        </p>
                      )}
                      <div
                        id="addr-pincode-suggestions"
                        className="flex flex-wrap gap-1.5 pt-1"
                        role="group"
                        aria-label="Bathinda pincode suggestions"
                      >
                        {serviceablePincodes.slice(0, 12).map((pin) => {
                          const isSelectedPin = formValues.pincode === pin;
                          return (
                            <button
                              key={pin}
                              type="button"
                              onClick={() => {
                                setFormValues((prev) => ({ ...prev, pincode: pin }));
                                if (fieldErrors.pincode) {
                                  setFieldErrors((prev) => ({ ...prev, pincode: "" }));
                                }
                                if (formBannerError) setFormBannerError("");
                              }}
                              aria-pressed={isSelectedPin}
                              className={cn(
                                "motion-btn px-2.5 py-1 rounded-pill text-[11px] font-bold font-tabular border",
                                isSelectedPin
                                  ? "bg-brand text-white border-brand"
                                  : "bg-surface text-body border-line hover:border-brand hover:text-brand"
                              )}
                            >
                              {pin}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row gap-3">
                    <button
                      type="submit"
                      disabled={saving}
                      className="motion-btn w-full sm:w-auto px-8 py-3 rounded-btn bg-brand hover:bg-brand-dark text-white text-xs sm:text-sm font-bold uppercase tracking-wider disabled:opacity-60 disabled:cursor-not-allowed shadow-soft"
                    >
                      {saving ? "Saving..." : "Deliver to this address"}
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>

        {/* Right: Desktop Order Summary */}
        <aside className="hidden lg:block lg:sticky lg:top-24 bg-surface border border-line rounded-card p-6 shadow-soft space-y-4">
          <h2 className="text-base font-bold text-ink border-b border-line pb-3">
            Order Summary
          </h2>
          <OrderSummaryPanel
            cart={cart}
            subtotal={subtotal}
            totalItems={totalItems}
            savings={savings}
          />
        </aside>
      </div>
    </div>
  );
}
