import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  MapPin,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Truck,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { api } from '../lib/api.js';
import { formatPrice } from '../lib/color.js';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Delhi', 'Goa', 'Gujarat', 'Haryana',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab',
  'Rajasthan', 'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'West Bengal',
];

export default function CheckoutPage() {
  const { user, cart, refreshCart, setAuthModalOpen, showToast } = useApp();

  const [step, setStep] = useState(1);
  const [totals, setTotals] = useState({ subtotal: 0, shippingFee: 0, taxAmount: 0, total: 0 });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const [form, setForm] = useState({
    shippingName: '',
    shippingEmail: '',
    shippingPhone: '',
    shippingAddress: '',
    shippingCity: '',
    shippingState: 'Maharashtra',
    shippingPincode: '',
    notes: '',
    paymentMethod: 'upi',
    upiId: '',
    cardNumber: '',
    cardExpiry: '',
    cardCvv: '',
  });

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        shippingName: prev.shippingName || user.display_name || '',
        shippingEmail: prev.shippingEmail || user.email || '',
      }));
      api
        .previewOrderTotals()
        .then((res) => {
          if (res.totals) setTotals(res.totals);
        })
        .catch(() => {});
    }
  }, [user, cart.total]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError('');
  };

  const validateAddress = () => {
    if (!form.shippingName.trim() || !form.shippingEmail.trim() || !form.shippingPhone.trim()) {
      return 'Please enter your name, email, and phone number.';
    }
    if (!/^[6-9]\d{9}$/.test(form.shippingPhone.replace(/\D/g, '').slice(-10))) {
      return 'Please enter a valid 10-digit Indian mobile number.';
    }
    if (!form.shippingAddress.trim() || !form.shippingCity.trim() || !form.shippingState.trim()) {
      return 'Please complete your delivery address and city.';
    }
    if (!/^\d{6}$/.test(form.shippingPincode.trim())) {
      return 'Please enter a valid 6-digit Indian PIN code.';
    }
    return '';
  };

  const validatePayment = () => {
    if (form.paymentMethod === 'upi') {
      if (form.upiId.trim() && !form.upiId.includes('@')) {
        return 'Please enter a valid UPI ID (e.g. name@upi).';
      }
    }
    if (form.paymentMethod === 'card') {
      const digits = form.cardNumber.replace(/\D/g, '');
      if (digits.length < 12) return 'Please enter a valid demo card number (12–16 digits).';
      if (!form.cardExpiry.trim()) return 'Please enter the expiry date (MM/YY).';
      if (!/^\d{3,4}$/.test(form.cardCvv.trim())) return 'Please enter a 3- or 4-digit CVV.';
    }
    return '';
  };

  const handleNext = () => {
    if (step === 1) {
      const msg = validateAddress();
      if (msg) return setError(msg);
      setStep(2);
    } else if (step === 2) {
      const msg = validatePayment();
      if (msg) return setError(msg);
      setStep(3);
    }
  };

  const handlePlaceOrder = async () => {
    setSubmitting(true);
    setError('');
    try {
      const digits = form.cardNumber.replace(/\D/g, '');
      const { order } = await api.checkout({
        shippingName: form.shippingName,
        shippingEmail: form.shippingEmail,
        shippingPhone: form.shippingPhone,
        shippingAddress: form.shippingAddress,
        shippingCity: form.shippingCity,
        shippingState: form.shippingState,
        shippingPincode: form.shippingPincode,
        notes: form.notes,
        paymentMethod: form.paymentMethod,
        upiId: form.upiId || 'demo@upi',
        cardLast4: digits ? digits.slice(-4) : '4242',
      });
      setConfirmedOrder(order);
      setStep(4);
      await refreshCart();
      showToast(`Order ${order.order_number} confirmed`);
    } catch (err) {
      setError(err.message || 'Could not place your order.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <ShoppingBag className="mx-auto h-8 w-8 text-vybly-plum" strokeWidth={1.5} />
        <h1 className="mt-5 font-display text-4xl font-normal text-vybly-ink">Sign in to check out</h1>
        <p className="mt-2 text-[13px] text-vybly-muted">
          Sign in to place your order and view delivery history in your account.
        </p>
        <button onClick={() => setAuthModalOpen(true)} className="btn-primary mt-7 px-8 py-3">
          Sign in to Continue
        </button>
      </div>
    );
  }

  if (step === 4 && confirmedOrder) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-14">
        <div className="border border-vybly-border bg-vybly-cream p-8 sm:p-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-vybly-blush text-vybly-plum">
            <CheckCircle2 className="h-7 w-7" strokeWidth={1.5} />
          </div>
          <p className="editorial-kicker mt-5">Order Confirmed</p>
          <h1 className="mt-2 font-display text-4xl font-normal text-vybly-ink">
            Thank you, {confirmedOrder.shipping_name.split(' ')[0]}
          </h1>
          <p className="mt-2 text-[13px] text-vybly-muted">
            Order <strong className="text-vybly-ink">{confirmedOrder.order_number}</strong> is confirmed. Estimated delivery by{' '}
            <strong className="text-vybly-ink">{confirmedOrder.estimated_delivery}</strong>.
          </p>

          <div className="mt-8 border border-vybly-border bg-vybly-ivory p-5 text-left space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-vybly-muted">
              <span>
                Shipping to:{' '}
                <strong className="text-vybly-ink">
                  {confirmedOrder.shipping_address}, {confirmedOrder.shipping_city},{' '}
                  {confirmedOrder.shipping_state} – {confirmedOrder.shipping_pincode}
                </strong>
              </span>
              <span className="chip-soft">
                {confirmedOrder.payment_method} · {confirmedOrder.payment_status}
              </span>
            </div>

            <div className="divide-y divide-vybly-border">
              {(confirmedOrder.items || []).map((it) => (
                <div key={it.id} className="flex items-center gap-3 py-3">
                  <img
                    src={it.product_image}
                    alt={it.product_name}
                    className="h-14 w-11 object-cover bg-vybly-blush/40"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-display text-lg text-vybly-ink">{it.product_name}</div>
                    <div className="text-[12px] text-vybly-muted">
                      Qty {it.quantity} × {formatPrice(it.unit_price)}
                    </div>
                  </div>
                  <div className="text-[13px] font-medium text-vybly-ink">
                    {formatPrice(it.line_total)}
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-vybly-border pt-3 space-y-1.5 text-[12px]">
              <div className="flex justify-between text-vybly-muted">
                <span>Subtotal</span>
                <span>{formatPrice(confirmedOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between text-vybly-muted">
                <span>Delivery</span>
                <span>{confirmedOrder.shipping_fee === 0 ? 'Complimentary' : formatPrice(confirmedOrder.shipping_fee)}</span>
              </div>
              <div className="flex justify-between text-vybly-muted">
                <span>GST (5%)</span>
                <span>{formatPrice(confirmedOrder.tax_amount)}</span>
              </div>
              <div className="flex justify-between pt-2 text-[15px] font-medium text-vybly-ink">
                <span>Total Paid</span>
                <span>{formatPrice(confirmedOrder.total)}</span>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/profile?tab=orders" className="btn-primary">
              <PackageCheck className="h-4 w-4" strokeWidth={1.5} /> View Order History
            </Link>
            <Link to="/explore" className="btn-secondary">
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-6 py-24 text-center">
        <ShoppingBag className="mx-auto h-8 w-8 text-vybly-subtle" strokeWidth={1.5} />
        <h1 className="mt-4 font-display text-3xl font-normal text-vybly-ink">Your bag is empty</h1>
        <p className="mt-1 text-[13px] text-vybly-muted">Add dresses, shoes, or accessories before checking out.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/outfit" className="btn-primary">Build an Outfit</Link>
          <Link to="/explore" className="btn-secondary">Explore Collection</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-10 sm:px-8">
      <Link
        to="/cart"
        className="mb-6 inline-flex items-center gap-2 text-[12px] uppercase tracking-[0.12em] text-vybly-muted hover:text-vybly-ink transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} /> Back to bag
      </Link>

      <h1 className="font-display text-4xl font-normal text-vybly-ink">Checkout</h1>

      <div className="mt-6 flex flex-wrap items-center gap-3 border-b border-vybly-border pb-6">
        {[
          { num: 1, label: 'Shipping', icon: MapPin },
          { num: 2, label: 'Payment', icon: CreditCard },
          { num: 3, label: 'Review', icon: PackageCheck },
        ].map(({ num, label, icon: Icon }) => (
          <button
            key={num}
            type="button"
            onClick={() => num < step && setStep(num)}
            className={`inline-flex items-center gap-2 border px-4 py-2 text-[11px] uppercase tracking-[0.12em] transition-colors ${
              step === num
                ? 'border-vybly-ink bg-vybly-ink text-vybly-ivory font-medium'
                : step > num
                  ? 'border-vybly-plum bg-vybly-blush text-vybly-plum'
                  : 'border-vybly-border text-vybly-subtle'
            }`}
          >
            <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{num}. {label}</span>
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-12">
        <div className="border border-vybly-border bg-vybly-cream p-7 sm:p-9 lg:col-span-7 space-y-5">
          {step === 1 && (
            <>
              <h2 className="font-display text-2xl font-normal text-vybly-ink">Shipping Details</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="editorial-kicker">Full Name *</label>
                  <input
                    className="input-soft mt-1.5"
                    value={form.shippingName}
                    onChange={(e) => updateField('shippingName', e.target.value)}
                    placeholder="Ananya Rao"
                  />
                </div>
                <div>
                  <label className="editorial-kicker">Mobile Number *</label>
                  <input
                    className="input-soft mt-1.5"
                    value={form.shippingPhone}
                    onChange={(e) => updateField('shippingPhone', e.target.value)}
                    placeholder="9876543210"
                  />
                </div>
              </div>
              <div>
                <label className="editorial-kicker">Email *</label>
                <input
                  type="email"
                  className="input-soft mt-1.5"
                  value={form.shippingEmail}
                  onChange={(e) => updateField('shippingEmail', e.target.value)}
                  placeholder="ananya@example.com"
                />
              </div>
              <div>
                <label className="editorial-kicker">Street Address / Apartment *</label>
                <textarea
                  rows={2}
                  className="input-soft mt-1.5 resize-none"
                  value={form.shippingAddress}
                  onChange={(e) => updateField('shippingAddress', e.target.value)}
                  placeholder="House no., street, landmark"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="editorial-kicker">City *</label>
                  <input
                    className="input-soft mt-1.5"
                    value={form.shippingCity}
                    onChange={(e) => updateField('shippingCity', e.target.value)}
                    placeholder="Mumbai"
                  />
                </div>
                <div>
                  <label className="editorial-kicker">State *</label>
                  <select
                    className="input-soft mt-1.5"
                    value={form.shippingState}
                    onChange={(e) => updateField('shippingState', e.target.value)}
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="editorial-kicker">PIN Code *</label>
                  <input
                    className="input-soft mt-1.5"
                    maxLength={6}
                    value={form.shippingPincode}
                    onChange={(e) => updateField('shippingPincode', e.target.value.replace(/\D/g, ''))}
                    placeholder="400001"
                  />
                </div>
              </div>
              <div>
                <label className="editorial-kicker">Delivery Note (optional)</label>
                <input
                  className="input-soft mt-1.5"
                  value={form.notes}
                  onChange={(e) => updateField('notes', e.target.value)}
                  placeholder="Leave with reception / call prior to delivery"
                />
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="font-display text-2xl font-normal text-vybly-ink">Payment Method</h2>
              <p className="text-[12px] text-vybly-muted">
                Simulated checkout — no real payment is processed.
              </p>

              <div className="space-y-3">
                {[
                  { id: 'upi', title: 'UPI (GPay / PhonePe / Paytm)', desc: 'Instant demo payment via UPI ID', icon: Smartphone },
                  { id: 'card', title: 'Credit / Debit Card', desc: 'Visa, Mastercard, RuPay (simulated)', icon: CreditCard },
                  { id: 'cod', title: 'Cash on Delivery (COD)', desc: 'Pay at your doorstep when delivered', icon: Truck },
                ].map(({ id, title, desc, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => updateField('paymentMethod', id)}
                    className={`flex w-full items-center gap-4 border p-4 text-left transition-colors ${
                      form.paymentMethod === id
                        ? 'border-vybly-ink bg-vybly-blush/50'
                        : 'border-vybly-border bg-vybly-ivory hover:border-vybly-plum'
                    }`}
                  >
                    <Icon className="h-5 w-5 text-vybly-plum" strokeWidth={1.5} />
                    <div className="flex-1">
                      <div className="text-[13px] font-medium text-vybly-ink">{title}</div>
                      <div className="text-[12px] text-vybly-muted">{desc}</div>
                    </div>
                    <span
                      className={`h-3.5 w-3.5 rounded-full border ${
                        form.paymentMethod === id
                          ? 'border-vybly-ink bg-vybly-ink'
                          : 'border-vybly-border-strong'
                      }`}
                    />
                  </button>
                ))}
              </div>

              {form.paymentMethod === 'upi' && (
                <div>
                  <label className="editorial-kicker">UPI ID (optional)</label>
                  <input
                    className="input-soft mt-1.5"
                    value={form.upiId}
                    onChange={(e) => updateField('upiId', e.target.value)}
                    placeholder="yourname@okaxis"
                  />
                </div>
              )}

              {form.paymentMethod === 'card' && (
                <div className="space-y-3 pt-1">
                  <div>
                    <label className="editorial-kicker">Card Number</label>
                    <input
                      className="input-soft mt-1.5"
                      maxLength={19}
                      value={form.cardNumber}
                      onChange={(e) => updateField('cardNumber', e.target.value)}
                      placeholder="4242 4242 4242 4242"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="editorial-kicker">Expiry (MM/YY)</label>
                      <input
                        className="input-soft mt-1.5"
                        maxLength={5}
                        value={form.cardExpiry}
                        onChange={(e) => updateField('cardExpiry', e.target.value)}
                        placeholder="08/29"
                      />
                    </div>
                    <div>
                      <label className="editorial-kicker">CVV</label>
                      <input
                        className="input-soft mt-1.5"
                        maxLength={4}
                        value={form.cardCvv}
                        onChange={(e) => updateField('cardCvv', e.target.value.replace(/\D/g, ''))}
                        placeholder="123"
                      />
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {step === 3 && (
            <>
              <h2 className="font-display text-2xl font-normal text-vybly-ink">Review &amp; Confirm</h2>
              <div className="border border-vybly-border bg-vybly-ivory p-4 text-[13px] space-y-1">
                <div className="font-medium text-vybly-ink">{form.shippingName} · {form.shippingPhone}</div>
                <div className="text-vybly-muted">
                  {form.shippingAddress}, {form.shippingCity}, {form.shippingState} – {form.shippingPincode}
                </div>
                <div className="pt-1 text-[12px] text-vybly-subtle">
                  Payment: <strong className="uppercase text-vybly-ink">{form.paymentMethod}</strong>
                  {form.paymentMethod === 'upi' && form.upiId ? ` (${form.upiId})` : ''}
                </div>
              </div>

              <div className="divide-y divide-vybly-border">
                {cart.items.map((item) => (
                  <div key={item.product_id} className="flex items-center gap-4 py-3">
                    <img
                      src={item.product.image_url}
                      alt={item.product.name}
                      className="h-16 w-12 object-cover bg-vybly-blush/40"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-display text-lg text-vybly-ink">{item.product.name}</div>
                      <div className="text-[12px] text-vybly-muted">Qty {item.quantity} × {formatPrice(item.product.price)}</div>
                    </div>
                    <div className="text-[13px] font-medium text-vybly-ink">
                      {formatPrice(item.lineTotal ?? item.product.price * item.quantity)}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {error && (
            <div className="border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
              {error}
            </div>
          )}

          <div className="flex items-center justify-between border-t border-vybly-border pt-5">
            {step > 1 ? (
              <button type="button" onClick={() => setStep(step - 1)} className="btn-secondary">
                <ArrowLeft className="h-3.5 w-3.5" /> Back
              </button>
            ) : (
              <span />
            )}

            {step < 3 ? (
              <button type="button" onClick={handleNext} className="btn-primary">
                Continue <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handlePlaceOrder}
                className="btn-primary px-7 py-3"
              >
                <ShieldCheck className="h-4 w-4" strokeWidth={1.5} />
                {submitting ? 'Placing order...' : `Place Order (${formatPrice(totals.total)})`}
              </button>
            )}
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 border border-vybly-border bg-vybly-cream p-6 space-y-5">
            <h3 className="editorial-kicker">
              Order Summary ({cart.itemCount} {cart.itemCount === 1 ? 'piece' : 'pieces'})
            </h3>

            <div className="max-h-64 overflow-y-auto space-y-3 pr-1">
              {cart.items.map((item) => (
                <div key={item.product_id} className="flex items-center gap-3 text-[12px]">
                  <img
                    src={item.product.image_url}
                    alt={item.product.name}
                    className="h-14 w-11 object-cover bg-vybly-blush/40"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-display text-base text-vybly-ink">{item.product.name}</div>
                    <div className="text-vybly-subtle">Qty {item.quantity}</div>
                  </div>
                  <div className="text-vybly-ink">
                    {formatPrice(item.lineTotal ?? item.product.price * item.quantity)}
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-vybly-border pt-4 space-y-2 text-[13px]">
              <div className="flex justify-between text-vybly-muted">
                <span>Subtotal</span>
                <span>{formatPrice(totals.subtotal || cart.total)}</span>
              </div>
              <div className="flex justify-between text-vybly-muted">
                <span>Delivery</span>
                <span>{totals.shippingFee === 0 ? 'Complimentary' : formatPrice(totals.shippingFee)}</span>
              </div>
              <div className="flex justify-between text-vybly-muted">
                <span>GST (5%)</span>
                <span>{formatPrice(totals.taxAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-vybly-border pt-3 font-display text-2xl text-vybly-ink">
                <span>Total</span>
                <span>{formatPrice(totals.total || cart.total)}</span>
              </div>
            </div>

            {totals.subtotal < 2999 && (
              <div className="border border-vybly-blush-deep bg-vybly-blush/60 px-3.5 py-2.5 text-[12px] text-vybly-plum">
                Add {formatPrice(2999 - totals.subtotal)} more for complimentary delivery.
              </div>
            )}

            <div className="flex items-center gap-2 text-[11px] text-vybly-subtle">
              <ShieldCheck className="h-4 w-4 text-vybly-plum" strokeWidth={1.5} />
              Simulated checkout · Complimentary 14-day exchanges
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
