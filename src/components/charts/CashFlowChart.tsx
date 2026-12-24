import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCurrency, formatMonthLabel } from '@/lib/format';
import type { CurrencyCode } from '@/types/database';

export interface MonthlyCashFlowDatum {
  monthKey: string;
  income: number;
  expense: number;
}

interface CashFlowChartProps {
  data: MonthlyCashFlowDatum[];
  currency: CurrencyCode;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ name: string; value: number; dataKey: string }>;
  label?: string;
  currency: CurrencyCode;
}

function CashFlowTooltip({ active, payload, label, currency }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const income = payload.find((p) => p.dataKey === 'income')?.value ?? 0;
  const expense = payload.find((p) => p.dataKey === 'expense')?.value ?? 0;
  const net = income - expense;

  return (
    <div className="min-w-[180px] rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 shadow-sm">
      <p className="text-[11.5px] font-medium text-[var(--text-muted)]">
        {label ? formatMonthLabel(label) : ''}
      </p>
      <div className="mt-2 space-y-1.5 text-[12.5px]">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
            <span className="h-2 w-2 rounded-xs bg-[#10B981]" />
            Income
          </span>
          <span className="font-money font-medium text-[var(--text-primary)]">
            {formatCurrency(income, currency, { decimals: 0 })}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
            <span className="h-2 w-2 rounded-xs bg-[#E11D48]" />
            Expenses
          </span>
          <span className="font-money font-medium text-[var(--text-primary)]">
            {formatCurrency(expense, currency, { decimals: 0 })}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-[var(--border)] pt-1.5">
          <span className="text-[var(--text-muted)]">Net</span>
          <span
            className={`font-money font-semibold ${
              net >= 0 ? 'text-[var(--income-text)]' : 'text-[var(--expense-text)]'
            }`}
          >
            {formatCurrency(net, currency, { decimals: 0, signed: true })}
          </span>
        </div>
      </div>
    </div>
  );
}

export function CashFlowChart({ data, currency }: CashFlowChartProps) {
  const hasData = data.some((d) => d.income > 0 || d.expense > 0);

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 4, left: -12, bottom: 0 }}
          barGap={4}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            stroke="var(--border)"
          />
          <XAxis
            dataKey="monthKey"
            tickFormatter={(val: string) => formatMonthLabel(val).split(' ')[0]}
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--text-muted)', fontSize: 11.5 }}
            dy={8}
          />
          <YAxis
            domain={hasData ? ['auto', 'auto'] : [0, 1000]}
            allowDecimals={false}
            tickFormatter={(val: number) =>
              formatCurrency(val, currency, { compact: true })
            }
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--text-muted)', fontSize: 11.5 }}
            width={58}
          />
          <Tooltip
            content={<CashFlowTooltip currency={currency} />}
            cursor={{ fill: 'var(--surface-subtle)', opacity: 0.7 }}
          />
          <Bar
            dataKey="income"
            name="Income"
            fill="#10B981"
            radius={[3, 3, 0, 0]}
            maxBarSize={22}
          />
          <Bar
            dataKey="expense"
            name="Expenses"
            fill="#E11D48"
            radius={[3, 3, 0, 0]}
            maxBarSize={22}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
