import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
  const navigate = useNavigate();

  const [step, setStep] = useState(1); // 1: Address, 2: Payment, 3: Review, 4: Confirmed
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
    paymentMethod: 'upi', // 'upi' | 'card' | 'cod'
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
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <ShoppingBag className="mx-auto h-10 w-10 text-[#6b537e]" />
        <h1 className="mt-4 text-3xl font-bold text-[#261f30]">Sign in to check out</h1>
        <p className="mt-2 text-sm text-[#6f627d]">
          Sign in to place your order and track delivery inside your profile.
        </p>
        <button onClick={() => setAuthModalOpen(true)} className="btn-primary mt-6 px-8 py-3">
          Sign in to Continue
        </button>
      </div>
    );
  }

  if (step === 4 && confirmedOrder) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="rounded-4xl glass-panel p-6 sm:p-10 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#edf5ef] text-[#3a7a52]">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#6f627d]">
            Order Confirmed
          </p>
          <h1 className="mt-1 text-3xl font-bold text-[#261f30]">
            Thank you, {confirmedOrder.shipping_name.split(' ')[0]}
          </h1>
          <p className="mt-2 text-sm text-[#6f627d]">
            Order <span className="font-bold text-[#261f30]">{confirmedOrder.order_number}</span>{' '}
            is confirmed. Estimated delivery by{' '}
            <span className="font-bold text-[#261f30]">{confirmedOrder.estimated_delivery}</span>.
          </p>

          <div className="mt-6 rounded-3xl bg-[#f8f3f8] border border-[#e9dee9] p-5 text-left space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6f627d]">
              <span>
                Shipping to: <strong className="text-[#261f30]">{confirmedOrder.shipping_address}, {confirmedOrder.shipping_city}, {confirmedOrder.shipping_state} – {confirmedOrder.shipping_pincode}</strong>
              </span>
              <span className="chip-soft uppercase">{confirmedOrder.payment_method} · {confirmedOrder.payment_status}</span>
            </div>

            <div className="divide-y divide-[#e8dce9] pt-2">
              {(confirmedOrder.items || []).map((it) => (
                <div key={it.id} className="flex items-center gap-3 py-2.5">
                  <img
                    src={it.product_image}
                    alt={it.product_name}
                    className="h-12 w-12 rounded-xl object-cover bg-white"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold text-[#261f30]">{it.product_name}</div>
                    <div className="text-xs text-[#6f627d]">Qty {it.quantity} × {formatPrice(it.unit_price)}</div>
                  </div>
                  <div className="text-sm font-bold text-[#261f30]">{formatPrice(it.line_total)}</div>
                </div>
              ))}
            </div>

            <div className="border-t border-[#e5d9e7] pt-3 space-y-1 text-xs">
              <div className="flex justify-between text-[#6f627d]">
                <span>Subtotal</span>
                <span>{formatPrice(confirmedOrder.subtotal)}</span>
              </div>
              <div className="flex justify-between text-[#6f627d]">
                <span>Delivery</span>
                <span>{confirmedOrder.shipping_fee === 0 ? 'Free' : formatPrice(confirmedOrder.shipping_fee)}</span>
              </div>
              <div className="flex justify-between text-[#6f627d]">
                <span>GST (5%)</span>
                <span>{formatPrice(confirmedOrder.tax_amount)}</span>
              </div>
              <div className="flex justify-between pt-2 text-base font-extrabold text-[#261f30]">
                <span>Total Paid</span>
                <span>{formatPrice(confirmedOrder.total)}</span>
              </div>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/profile?tab=orders" className="btn-primary">
              <PackageCheck className="h-4 w-4" /> View Order History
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
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <ShoppingBag className="mx-auto h-10 w-10 text-[#9c86a8]" />
        <h1 className="mt-4 text-2xl font-bold text-[#261f30]">Your cart is empty</h1>
        <p className="mt-1 text-sm text-[#6f627d]">Add dresses, shoes, or accessories before checking out.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/outfit" className="btn-primary">Build an Outfit</Link>
          <Link to="/explore" className="btn-secondary">Browse Shop</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link to="/cart" className="btn-ghost mb-4 inline-flex !px-2">
        <ArrowLeft className="h-4 w-4" /> Back to cart
      </Link>

      <h1 className="text-3xl font-bold text-[#261f30]">Checkout</h1>

      {/* Progress steps */}
      <div className="mt-5 flex items-center gap-2 sm:gap-4">
        {[
          { num: 1, label: 'Shipping', icon: MapPin },
          { num: 2, label: 'Payment', icon: CreditCard },
          { num: 3, label: 'Review', icon: PackageCheck },
        ].map(({ num, label, icon: Icon }) => (
          <button
            key={num}
            type="button"
            onClick={() => num < step && setStep(num)}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
              step === num
                ? 'bg-[#6b537e] text-white'
                : step > num
                  ? 'bg-[#edf5ef] text-[#3a7a52]'
                  : 'bg-[#f4eef5] text-[#8d7d9c]'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{num}. {label}</span>
          </button>
        ))}
      </div>

      <div className="mt-7 grid gap-8 lg:grid-cols-12">
        {/* Main Step Card */}
        <div className="rounded-4xl glass-panel p-6 sm:p-8 lg:col-span-7 space-y-5">
          {step === 1 && (
            <>
              <h2 className="text-xl font-bold text-[#261f30]">Shipping Details</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-[#6f627d]">Full Name *</label>
                  <input
                    className="input-soft mt-1"
                    value={form.shippingName}
                    onChange={(e) => updateField('shippingName', e.target.value)}
                    placeholder="Priya Sharma"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-[#6f627d]">Mobile Number *</label>
                  <input
                    className="input-soft mt-1"
                    value={form.shippingPhone}
                    onChange={(e) => updateField('shippingPhone', e.target.value)}
                    placeholder="9876543210"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[#6f627d]">Email *</label>
                <input
                  type="email"
                  className="input-soft mt-1"
                  value={form.shippingEmail}
                  onChange={(e) => updateField('shippingEmail', e.target.value)}
                  placeholder="priya@example.com"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[#6f627d]">Street Address / Apartment *</label>
                <textarea
                  rows={2}
                  className="input-soft mt-1 resize-none"
                  value={form.shippingAddress}
                  onChange={(e) => updateField('shippingAddress', e.target.value)}
                  placeholder="House no., street, landmark"
                />
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-[#6f627d]">City *</label>
                  <input
                    className="input-soft mt-1"
                    value={form.shippingCity}
                    onChange={(e) => updateField('shippingCity', e.target.value)}
                    placeholder="Mumbai"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-[#6f627d]">State *</label>
                  <select
                    className="input-soft mt-1"
                    value={form.shippingState}
                    onChange={(e) => updateField('shippingState', e.target.value)}
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-[#6f627d]">PIN Code *</label>
                  <input
                    className="input-soft mt-1"
                    maxLength={6}
                    value={form.shippingPincode}
                    onChange={(e) => updateField('shippingPincode', e.target.value.replace(/\D/g, ''))}
                    placeholder="400001"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-[#6f627d]">Delivery Note (optional)</label>
                <input
                  className="input-soft mt-1"
                  value={form.notes}
                  onChange={(e) => updateField('notes', e.target.value)}
                  placeholder="Leave with security / call before delivery"
                />
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="text-xl font-bold text-[#261f30]">Payment Method</h2>
              <p className="text-xs text-[#6f627d]">
                Demo checkout — no real money will be charged.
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
                    className={`flex w-full items-center gap-3.5 rounded-2xl border p-4 text-left transition ${
                      form.paymentMethod === id
                        ? 'border-[#6b537e] bg-[#f7f0f7]'
                        : 'border-[#e8dce9] bg-white hover:bg-[#faf6fa]'
                    }`}
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#efe5f1] text-[#5d476e]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-bold text-[#261f30]">{title}</div>
                      <div className="text-xs text-[#6f627d]">{desc}</div>
                    </div>
                    <span
                      className={`h-4 w-4 rounded-full border-2 ${
                        form.paymentMethod === id
                          ? 'border-[#6b537e] bg-[#6b537e]'
                          : 'border-[#cdbed1]'
                      }`}
                    />
                  </button>
                ))}
              </div>

              {form.paymentMethod === 'upi' && (
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-[#6f627d]">UPI ID (optional in demo)</label>
                  <input
                    className="input-soft mt-1"
                    value={form.upiId}
                    onChange={(e) => updateField('upiId', e.target.value)}
                    placeholder="yourname@okaxis"
                  />
                </div>
              )}

              {form.paymentMethod === 'card' && (
                <div className="space-y-3 pt-1">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-[#6f627d]">Card Number</label>
                    <input
                      className="input-soft mt-1"
                      maxLength={19}
                      value={form.cardNumber}
                      onChange={(e) => updateField('cardNumber', e.target.value)}
                      placeholder="4242 4242 4242 4242"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-[#6f627d]">Expiry (MM/YY)</label>
                      <input
                        className="input-soft mt-1"
                        maxLength={5}
                        value={form.cardExpiry}
                        onChange={(e) => updateField('cardExpiry', e.target.value)}
                        placeholder="08/29"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold uppercase tracking-wider text-[#6f627d]">CVV</label>
                      <input
                        className="input-soft mt-1"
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
              <h2 className="text-xl font-bold text-[#261f30]">Review &amp; Confirm</h2>
              <div className="rounded-2xl bg-[#f8f3f8] border border-[#eae0eb] p-4 text-sm space-y-1">
                <div className="font-bold text-[#261f30]">{form.shippingName} · {form.shippingPhone}</div>
                <div className="text-[#6f627d]">
                  {form.shippingAddress}, {form.shippingCity}, {form.shippingState} – {form.shippingPincode}
                </div>
                <div className="text-xs text-[#6f627d] pt-1">
                  Payment: <strong className="uppercase text-[#261f30]">{form.paymentMethod}</strong>
                  {form.paymentMethod === 'upi' && form.upiId ? ` (${form.upiId})` : ''}
                </div>
              </div>

              <div className="divide-y divide-[#eee5ef]">
                {cart.items.map((item) => (
                  <div key={item.product_id} className="flex items-center gap-3 py-3">
                    <img
                      src={item.product.image_url}
                      alt={item.product.name}
                      className="h-14 w-12 rounded-xl object-cover bg-[#f5eef5]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold text-[#261f30]">{item.product.name}</div>
                      <div className="text-xs text-[#6f627d]">Qty {item.quantity} × {formatPrice(item.product.price)}</div>
                    </div>
                    <div className="text-sm font-bold text-[#261f30]">
                      {formatPrice(item.lineTotal ?? item.product.price * item.quantity)}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <div className="flex items-center justify-between pt-3">
            {step > 1 ? (
              <button type="button" onClick={() => setStep(step - 1)} className="btn-secondary">
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
            ) : (
              <span />
            )}

            {step < 3 ? (
              <button type="button" onClick={handleNext} className="btn-primary">
                Continue <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handlePlaceOrder}
                className="btn-primary px-7 py-3"
              >
                <ShieldCheck className="h-4 w-4" />
                {submitting ? 'Placing order...' : `Place Order (${formatPrice(totals.total)})`}
              </button>
            )}
          </div>
        </div>

        {/* Summary Sidebar */}
        <div className="lg:col-span-5">
          <div className="sticky top-24 rounded-4xl glass-panel p-6 space-y-4">
            <h3 className="text-base font-bold text-[#261f30]">
              Order Summary ({cart.itemCount} {cart.itemCount === 1 ? 'item' : 'items'})
            </h3>

            <div className="max-h-60 overflow-y-auto space-y-2.5 pr-1">
              {cart.items.map((item) => (
                <div key={item.product_id} className="flex items-center gap-3 text-xs">
                  <img
                    src={item.product.image_url}
                    alt={item.product.name}
                    className="h-11 w-10 rounded-lg object-cover bg-[#f5eef5]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-[#261f30]">{item.product.name}</div>
                    <div className="text-[#6f627d]">Qty {item.quantity}</div>
                  </div>
                  <div className="font-bold text-[#261f30]">
                    {formatPrice(item.lineTotal ?? item.product.price * item.quantity)}
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-[#eae0eb] pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-[#6f627d]">
                <span>Subtotal</span>
                <span>{formatPrice(totals.subtotal || cart.total)}</span>
              </div>
              <div className="flex justify-between text-[#6f627d]">
                <span>Delivery</span>
                <span>
                  {totals.shippingFee === 0 ? (
                    <span className="font-semibold text-[#3a7a52]">Free</span>
                  ) : (
                    formatPrice(totals.shippingFee)
                  )}
                </span>
              </div>
              <div className="flex justify-between text-[#6f627d]">
                <span>GST (5%)</span>
                <span>{formatPrice(totals.taxAmount)}</span>
              </div>
              <div className="flex justify-between border-t border-[#eae0eb] pt-3 text-lg font-extrabold text-[#261f30]">
                <span>Total</span>
                <span>{formatPrice(totals.total || cart.total)}</span>
              </div>
            </div>

            {totals.subtotal < 2999 && (
              <div className="rounded-2xl bg-[#f7f1f7] px-3.5 py-2.5 text-xs font-medium text-[#5d476e]">
                Add {formatPrice(2999 - totals.subtotal)} more for free shipping across India.
              </div>
            )}

            <div className="flex items-center gap-2 text-[11px] text-[#6f627d]">
              <ShieldCheck className="h-4 w-4 text-[#6b537e]" />
              Secure simulated checkout · Free returns within 7 days
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
