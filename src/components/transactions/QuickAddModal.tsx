import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Repeat, X } from 'lucide-react';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { CURRENCIES, getTodayISO } from '@/lib/format';
import { PAYMENT_METHODS } from '@/lib/constants';
import { cn } from '@/lib/utils';
import type {
  Category,
  CurrencyCode,
  PaymentMethod,
  Transaction,
  TransactionInput,
  TransactionType,
} from '@/types/database';

interface QuickAddModalProps {
  open: boolean;
  onClose: () => void;
  categories: Category[];
  currency: CurrencyCode;
  editingTransaction?: Transaction | null;
  onSubmit: (input: TransactionInput, editingId?: string) => Promise<void>;
  isSubmitting: boolean;
}

export function QuickAddModal({
  open,
  onClose,
  categories,
  currency,
  editingTransaction,
  onSubmit,
  isSubmitting,
}: QuickAddModalProps) {
  const amountRef = useRef<HTMLInputElement>(null);

  const [type, setType] = useState<TransactionType>('expense');
  const [amount, setAmount] = useState('');
  const [merchant, setMerchant] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [date, setDate] = useState<string>(getTodayISO());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [note, setNote] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  useEffect(() => {
    if (!open) return;

    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmount(String(editingTransaction.amount));
      setMerchant(editingTransaction.merchant ?? '');
      setCategoryId(editingTransaction.category_id ?? '');
      setDate(editingTransaction.transaction_date);
      setPaymentMethod(editingTransaction.payment_method);
      setNote(editingTransaction.note ?? '');
      setIsRecurring(editingTransaction.is_recurring);
      setError(null);
    } else {
      setType('expense');
      setAmount('');
      setMerchant('');
      const firstExpenseCat = categories.find((c) => c.type === 'expense');
      setCategoryId(firstExpenseCat?.id ?? '');
      setDate(getTodayISO());
      setPaymentMethod('UPI');
      setNote('');
      setIsRecurring(false);
      setError(null);
    }

    const timer = setTimeout(() => amountRef.current?.focus(), 40);
    return () => clearTimeout(timer);
  }, [open, editingTransaction, categories]);

  // Keep category aligned when switching Expense / Income
  useEffect(() => {
    if (!open) return;
    if (categoryId && filteredCategories.some((c) => c.id === categoryId)) return;
    setCategoryId(filteredCategories[0]?.id ?? '');
  }, [type, filteredCategories, categoryId, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const currencySymbol = CURRENCIES[currency]?.symbol ?? '₹';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount.replace(/,/g, ''));
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('Enter an amount greater than 0.');
      amountRef.current?.focus();
      return;
    }
    if (!date) {
      setError('Choose a transaction date.');
      return;
    }

    setError(null);
    await onSubmit(
      {
        type,
        amount: numericAmount,
        category_id: categoryId || null,
        transaction_date: date,
        payment_method: paymentMethod,
        merchant: merchant.trim() || null,
        note: note.trim() || null,
        is_recurring: isRecurring,
        recurring_interval: isRecurring ? 'monthly' : null,
      },
      editingTransaction?.id
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div
        className="animate-fade-in fixed inset-0 bg-black/35"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={editingTransaction ? 'Edit transaction' : 'Add transaction'}
        className="animate-modal-in relative z-10 w-full max-w-md rounded-t-xl border border-[var(--border)] bg-[var(--surface)] sm:rounded-xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
          <h2 className="text-[14.5px] font-semibold text-[var(--text-primary)]">
            {editingTransaction ? 'Edit entry' : 'New entry'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[var(--text-muted)] transition-colors duration-150 hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {/* Segmented Type Toggle */}
          <div className="grid grid-cols-2 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-1">
            {(['expense', 'income'] as const).map((t) => {
              const active = type === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={cn(
                    'rounded-md py-1.5 text-[13px] font-medium transition-colors duration-150',
                    active
                      ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-2xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  )}
                >
                  {t === 'expense' ? 'Expense' : 'Income'}
                </button>
              );
            })}
          </div>

          {/* Amount Input */}
          <div>
            <label
              htmlFor="tx-amount"
              className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]"
            >
              Amount
            </label>
            <div className="flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 focus-within:border-[var(--border-strong)]">
              <span className="font-money mr-2 text-[20px] font-medium text-[var(--text-muted)]">
                {currencySymbol}
              </span>
              <input
                ref={amountRef}
                id="tx-amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="font-money w-full bg-transparent text-[24px] font-semibold text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]/50"
                required
              />
            </div>
          </div>

          {/* Merchant / Title */}
          <div>
            <label
              htmlFor="tx-merchant"
              className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]"
            >
              Merchant or title
            </label>
            <input
              id="tx-merchant"
              type="text"
              placeholder={type === 'expense' ? 'e.g. Third Wave Coffee, Swiggy' : 'e.g. Salary, Client Invoice'}
              value={merchant}
              onChange={(e) => setMerchant(e.target.value)}
              className="h-9.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[13.5px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]/70 focus:border-[var(--border-strong)]"
            />
          </div>

          {/* Category & Date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="tx-category"
                className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]"
              >
                Category
              </label>
              <div className="relative flex items-center">
                <span className="pointer-events-none absolute left-2.5 text-[var(--text-muted)]">
                  <CategoryIcon
                    name={filteredCategories.find((c) => c.id === categoryId)?.icon}
                    className="h-3.5 w-3.5"
                  />
                </span>
                <select
                  id="tx-category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="h-9.5 w-full appearance-none rounded-lg border border-[var(--border)] bg-[var(--surface)] pl-8 pr-3 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
                >
                  {filteredCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                  {filteredCategories.length === 0 && (
                    <option value="">Uncategorized</option>
                  )}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="tx-date"
                className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]"
              >
                Date
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-9.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
                required
              />
            </div>
          </div>

          {/* Payment Method chips */}
          <div>
            <span className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]">
              Payment method
            </span>
            <div className="grid grid-cols-4 gap-1.5">
              {PAYMENT_METHODS.map((pm) => {
                const active = paymentMethod === pm;
                return (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => setPaymentMethod(pm)}
                    className={cn(
                      'rounded-md border px-2 py-1.5 text-[12px] font-medium transition-colors duration-150',
                      active
                        ? 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--accent-fg)]'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
                    )}
                  >
                    {pm === 'Bank Transfer' ? 'Bank' : pm}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Note */}
          <div>
            <label
              htmlFor="tx-note"
              className="mb-1.5 block text-[12px] font-medium text-[var(--text-secondary)]"
            >
              Note <span className="font-normal text-[var(--text-muted)]">(optional)</span>
            </label>
            <input
              id="tx-note"
              type="text"
              placeholder="Add tag, receipt ref, or context"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="h-9.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-[13px] text-[var(--text-primary)] outline-none placeholder:text-[var(--text-muted)]/70 focus:border-[var(--border-strong)]"
            />
          </div>

          {/* Monthly recurring toggle */}
          <div className="flex items-center justify-between rounded-lg border border-[var(--border)] px-3 py-2.5">
            <div className="flex items-center gap-2.5">
              <Repeat className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.75} />
              <div>
                <p className="text-[12.5px] font-medium text-[var(--text-primary)]">
                  Monthly recurring
                </p>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Flag rent, salary, or subscriptions
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isRecurring}
              onClick={() => setIsRecurring((v) => !v)}
              className={cn(
                'relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors duration-150',
                isRecurring ? 'bg-[#059669]' : 'bg-[var(--border-strong)]'
              )}
            >
              <span
                className={cn(
                  'pointer-events-none inline-block h-4 w-4 translate-y-0.5 rounded-full bg-white transition-transform duration-150',
                  isRecurring ? 'translate-x-4.5' : 'translate-x-0.5'
                )}
              />
            </button>
          </div>

          {error && (
            <p className="text-[12px] font-medium text-[var(--expense-text)]">{error}</p>
          )}

          {/* Submit row */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-9 rounded-lg border border-[var(--border)] px-4 text-[13px] font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-9 rounded-lg bg-[var(--accent)] px-5 text-[13px] font-medium text-[var(--accent-fg)] transition-colors duration-150 hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {isSubmitting
                ? 'Saving...'
                : editingTransaction
                  ? 'Save changes'
                  : type === 'income'
                    ? 'Record income'
                    : 'Add expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
