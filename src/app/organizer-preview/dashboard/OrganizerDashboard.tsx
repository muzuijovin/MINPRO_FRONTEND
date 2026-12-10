'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import withAuthGuard from '@/hoc/withAuthGuard';
import { axiosInstance } from '@/lib/axios-instance.lib';

import {
  CalendarDays,
  Ticket,
  CircleDollarSign,
  UsersRound,
  ChartNoAxesCombined,
  CreditCard,
  ArrowRight,
} from 'lucide-react';

import type { LucideIcon } from 'lucide-react';

// =====================================================
// TYPES
// =====================================================

type TransactionStatus =
  | 'WAITING_FOR_PAYMENT'
  | 'WAITING_FOR_CONFIRMATION'
  | 'PAID'
  | 'REJECTED'
  | 'EXPIRED'
  | 'CANCELLED';

type StatisticsPeriod = 'day' | 'month' | 'year';

type ChartMetric = 'ticketsSold' | 'revenue';

type DashboardOverview = {
  totalEvents: number;
  totalTicketsSold: number;
  totalRevenue: number;
  totalAttendees: number;
};

type DashboardStatistic = {
  label: string;
  ticketsSold: number;
  revenue: number;
};

type StatisticsResponse = {
  period: StatisticsPeriod;
  statistics: DashboardStatistic[];
};

type OrganizerTransaction = {
  transactionCode: string;
  quantity: number;
  ticketPrice: string | number;
  finalAmount: string | number;
  status: TransactionStatus;
  createdAt: string;
  submittedProofAt: string | null;
  events: {
    title: string;
    slug: string;
  };
  users: {
    username: string;
    email: string;
  };
};

type TransactionsResponse = {
  transactions: OrganizerTransaction[];
  totalTransactions: number;
};

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

// =====================================================
// HELPERS
// =====================================================

const rupiah = (value: number) =>
  `Rp ${new Intl.NumberFormat('id-ID').format(value)}`;

const formatNumber = (value: number) =>
  new Intl.NumberFormat('en-US').format(value);

const formatDate = (value: string | null | undefined) => {
  if (!value) return 'Date not set';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '-';

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
};

function formatAxisValue(value: number, metric: ChartMetric) {
  if (metric === 'ticketsSold') {
    return formatNumber(value);
  }

  if (value >= 1_000_000) {
    return `${Number((value / 1_000_000).toFixed(1))}M`;
  }

  if (value >= 1_000) {
    return `${Number((value / 1_000).toFixed(1))}K`;
  }

  return formatNumber(value);
}

function getNiceMax(value: number, metric: ChartMetric) {
  if (metric === 'ticketsSold') {
    return Math.max(4, Math.ceil(value / 4) * 4);
  }

  if (value <= 0) return 400_000;

  const roughStep = value / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const normalized = roughStep / magnitude;

  let niceStep = 1;

  if (normalized > 5) {
    niceStep = 10;
  } else if (normalized > 2) {
    niceStep = 5;
  } else if (normalized > 1) {
    niceStep = 2;
  }

  return niceStep * magnitude * 4;
}

// =====================================================
// API SERVICES
// =====================================================

async function getDashboardOverview() {
  const response = await axiosInstance.get<
    ApiResponse<DashboardOverview>
  >('/api/v1/organizer-dashboard/overview');

  return response.data.data;
}

async function getDashboardStatistics(
  period: StatisticsPeriod,
) {
  const response = await axiosInstance.get<
    ApiResponse<StatisticsResponse>
  >('/api/v1/organizer-dashboard/statistics', {
    params: { period },
  });

  return response.data.data;
}

async function getOrganizerTransactions() {
  const response = await axiosInstance.get<
    ApiResponse<TransactionsResponse>
  >('/api/v1/organizer-dashboard/transactions');

  return response.data.data;
}

// =====================================================
// REUSABLE COMPONENTS
// =====================================================

function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-h-[235px] flex-col items-center justify-center px-4 py-8 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#EEF3FF] text-[#5976D4]">
        <Icon size={22} />
      </div>

      <p className="text-[13px] font-bold text-[#061B3A]">
        {title}
      </p>

      <p className="mt-2 max-w-[270px] text-[12px] leading-5 text-[#7D90B2]">
        {description}
      </p>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="flex min-h-[235px] items-center justify-center text-[12px] text-[#8293B5]">
      Loading data...
    </div>
  );
}

function ErrorState() {
  return (
    <div className="flex min-h-[235px] items-center justify-center px-4 text-center text-[12px] text-red-600">
      Failed to load data. Please refresh the page.
    </div>
  );
}

function Panel({
  title,
  description,
  href,
  children,
  action,
}: {
  title: string;
  description: string;
  href?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-2xl border border-[#DFE7F7] bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E4EBF8] pb-4">
        <div>
          <h2 className="text-[17px] font-bold text-[#061B3A]">
            {title}
          </h2>

          <p className="mt-1 text-[12px] text-[#8293B5]">
            {description}
          </p>
        </div>

        {action}

        {href && (
          <Link
            href={href}
            className="inline-flex shrink-0 items-center gap-1 text-[12px] font-semibold text-[#FE650E] hover:underline"
          >
            View All
            <ArrowRight size={14} />
          </Link>
        )}
      </div>

      {children}
    </section>
  );
}

// =====================================================
// EVENT STATISTICS CHART
// =====================================================

function StatisticsChart({
  statistics,
  period,
}: {
  statistics: DashboardStatistic[];
  period: StatisticsPeriod;
}) {
  const [metric, setMetric] = useState<ChartMetric>('ticketsSold');

  const metricLabel =
    metric === 'ticketsSold' ? 'Tickets Sold' : 'Revenue';

  const values = statistics.map((item) =>
    Math.max(0, Number(item[metric]) || 0),
  );

  const maxValue = Math.max(...values, 0);

  const axisMax = getNiceMax(maxValue, metric);

  const ticks = [4, 3, 2, 1, 0].map(
    (index) => (axisMax / 4) * index,
  );

  const totalValue = values.reduce(
    (total, value) => total + value,
    0,
  );

  return (
    <div className="py-5">
      {/* METRIC SELECTOR */}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[12px] font-semibold text-[#52688C]">
            {metricLabel} by{' '}
            {period.charAt(0).toUpperCase() + period.slice(1)}
          </p>

          <p className="mt-1 text-[11px] text-[#8293B5]">
            Total:{' '}
            <span className="font-semibold text-[#061B3A]">
              {metric === 'ticketsSold'
                ? `${formatNumber(totalValue)} tickets`
                : rupiah(totalValue)}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="statistics-metric"
            className="text-[11px] text-[#8293B5]"
          >
            Metric
          </label>

          <select
            id="statistics-metric"
            value={metric}
            onChange={(event) =>
              setMetric(event.target.value as ChartMetric)
            }
            className="h-9 rounded-lg border border-[#E2E8F7] bg-[#F6F8FF] px-3 text-[11px] font-medium text-[#061B3A] outline-none focus:border-[#FE650E]"
          >
            <option value="ticketsSold">Tickets Sold</option>
            <option value="revenue">Revenue</option>
          </select>
        </div>
      </div>

      {/* CHART */}

      <div className="w-full overflow-x-auto">
        <div
          className="min-w-[430px]"
          style={{
            width: '100%',
          }}
        >
          <div className="flex h-[260px] gap-3">
            {/* Y AXIS */}

            <div className="flex w-[48px] shrink-0 flex-col justify-between pb-0 text-right">
              {ticks.map((tick, index) => (
                <span
                  key={index}
                  className="text-[10px] leading-none text-[#8293B5]"
                >
                  {formatAxisValue(tick, metric)}
                </span>
              ))}
            </div>

            {/* PLOT AREA */}

            <div className="relative min-w-0 flex-1">
              {/* GRID LINES */}

              <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
                {ticks.map((_, index) => (
                  <div
                    key={index}
                    className="border-t border-dashed border-[#E7EDF8]"
                  />
                ))}
              </div>

              {/* BARS */}

              <div className="absolute inset-0 flex items-end justify-around gap-1 px-2">
                {statistics.map((item, index) => {
                  const value = values[index];

                  const height =
                    axisMax > 0
                      ? (value / axisMax) * 100
                      : 0;

                  return (
                    <div
                      key={`${item.label}-${index}`}
                      className="group relative flex h-full min-w-0 flex-1 items-end justify-center"
                    >
                      <div
                        className="relative z-10 w-full max-w-[30px] rounded-t-[5px] bg-[#FE650E] transition-colors hover:bg-[#E5570B]"
                        style={{
                          height:
                            value > 0
                              ? `${Math.max(height, 1)}%`
                              : '0%',
                        }}
                        title={`${item.label}: ${
                          metric === 'ticketsSold'
                            ? `${formatNumber(value)} tickets`
                            : rupiah(value)
                        }`}
                      />

                      {/* TOOLTIP */}

                      <div className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#061B3A] px-3 py-2 text-[10px] text-white shadow-lg group-hover:block">
                        <p className="font-bold">{item.label}</p>

                        <p>
                          Tickets:{' '}
                          {formatNumber(item.ticketsSold)}
                        </p>

                        <p>Revenue: {rupiah(item.revenue)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* X AXIS */}

          <div className="mt-3 flex gap-3">
            <div className="w-[48px] shrink-0" />

            <div className="flex min-w-0 flex-1 justify-around gap-1 px-2">
              {statistics.map((item, index) => (
                <div
                  key={`${item.label}-${index}`}
                  className="min-w-0 flex-1 text-center"
                >
                  <span
                    className="block truncate text-[10px] text-[#8293B5]"
                    title={item.label}
                  >
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* LEGEND */}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2FA] pt-4">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-sm bg-[#FE650E]" />

          <span className="text-[11px] text-[#8293B5]">
            {metricLabel}
          </span>
        </div>

        <p className="text-[11px] text-[#8293B5]">
          Hover over a bar to view details.
        </p>
      </div>
    </div>
  );
}

// =====================================================
// ORGANIZER DASHBOARD PAGE
// =====================================================

function OrganizerDashboardPage() {
  const [period, setPeriod] =
    useState<StatisticsPeriod>('month');

  // ===================================================
  // REACT QUERY
  // ===================================================

  const {
    data: dashboardOverview,
    isLoading: overviewLoading,
    isError: overviewError,
  } = useQuery({
    queryKey: ['organizer-dashboard-overview'],
    queryFn: getDashboardOverview,
  });

  const {
    data: dashboardStatistics,
    isLoading: statisticsLoading,
    isError: statisticsError,
  } = useQuery({
    queryKey: ['organizer-dashboard-statistics', period],
    queryFn: () => getDashboardStatistics(period),
  });

  const {
    data: organizerTransactions,
    isLoading: transactionsLoading,
    isError: transactionsError,
  } = useQuery({
    queryKey: ['organizer-dashboard-transactions'],
    queryFn: getOrganizerTransactions,
  });

  // ===================================================
  // DATA FROM BACKEND
  // ===================================================

  const totalEvents =
    dashboardOverview?.totalEvents ?? 0;

  const totalTicketsSold =
    dashboardOverview?.totalTicketsSold ?? 0;

  const totalRevenue =
    dashboardOverview?.totalRevenue ?? 0;

  const totalAttendees =
    dashboardOverview?.totalAttendees ?? 0;

  const statistics =
    dashboardStatistics?.statistics ?? [];

  const transactions =
    organizerTransactions?.transactions ?? [];

  const hasStatistics = statistics.some(
    (item) =>
      Number(item.ticketsSold) > 0 ||
      Number(item.revenue) > 0,
  );

  // ===================================================
  // DASHBOARD CARDS
  // ===================================================

  const cards = [
    {
      label: 'Total Events',
      value: formatNumber(totalEvents),
      detail: 'Total events created',
      icon: CalendarDays,
      bg: 'bg-[#EEF3FF]',
      color: 'text-[#4D80FF]',
    },
    {
      label: 'Total Tickets Sold',
      value: formatNumber(totalTicketsSold),
      detail: 'Total tickets sold for your events',
      icon: Ticket,
      bg: 'bg-[#FFF0E8]',
      color: 'text-[#FE650E]',
    },
    {
      label: 'Total Revenue',
      value: rupiah(totalRevenue),
      detail: 'Revenue from paid transactions',
      icon: CircleDollarSign,
      bg: 'bg-[#E7F8EF]',
      color: 'text-[#00B979]',
    },
    {
      label: 'Total Attendees',
      value: formatNumber(totalAttendees),
      detail: 'Attendees with paid transactions',
      icon: UsersRound,
      bg: 'bg-[#F1EAFE]',
      color: 'text-[#8C4BFF]',
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1450px]">
      {/* ============================================= */}
      {/* DASHBOARD STATISTICS CARDS                    */}
      {/* ============================================= */}

      <div className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(
          ({
            label,
            value,
            detail,
            icon: Icon,
            bg,
            color,
          }) => (
            <div
              key={label}
              className="min-h-[165px] rounded-2xl border border-[#DFE7F7] bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-[13px] font-medium text-[#385078]">
                  {label}
                </p>

                <div
                  className={`rounded-xl p-3 ${bg} ${color}`}
                >
                  <Icon size={19} />
                </div>
              </div>

              <p className="mt-3 break-words text-[26px] font-extrabold tracking-tight text-[#061B3A]">
                {overviewLoading
                  ? '...'
                  : overviewError
                    ? 'Error'
                    : value}
              </p>

              <p className="mt-1 text-[11px] text-[#92A1BF]">
                {detail}
              </p>
            </div>
          ),
        )}
      </div>

      {/* ============================================= */}
      {/* EVENT STATISTICS AND TRANSACTIONS            */}
      {/* ============================================= */}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* EVENT STATISTICS */}

        <div className="xl:col-span-7">
          <Panel
            title="Event Statistics"
            description="Track ticket sales and revenue over time."
            action={
              <div className="flex rounded-xl border border-[#E2E8F7] bg-[#F4F6FF] p-1">
                {(
                  ['day', 'month', 'year'] as const
                ).map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setPeriod(item)}
                    className={`rounded-lg px-3 py-2 text-[11px] capitalize transition-colors ${
                      period === item
                        ? 'border border-[#FFD5C0] bg-white font-semibold text-[#FE650E]'
                        : 'text-[#52688C] hover:text-[#FE650E]'
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            }
          >
            {statisticsLoading ? (
              <LoadingState />
            ) : statisticsError ? (
              <ErrorState />
            ) : hasStatistics ? (
              <StatisticsChart
                statistics={statistics}
                period={period}
              />
            ) : (
              <EmptyState
                icon={ChartNoAxesCombined}
                title="No Statistics Available Yet"
                description="Sales and revenue data will appear here once events and transactions are recorded."
              />
            )}
          </Panel>
        </div>

        {/* TRANSACTIONS OVERVIEW */}

        <div className="xl:col-span-5">
          <Panel
            title="Transactions Overview"
            description="Latest ticket transactions for your events."
            href="/organizer-preview/transactions"
          >
            {transactionsLoading ? (
              <LoadingState />
            ) : transactionsError ? (
              <ErrorState />
            ) : transactions.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="mt-4 w-full min-w-[440px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E4EBF8] text-[10px] text-[#8293B5]">
                      <th className="py-3">DATE</th>
                      <th>EVENT & CUSTOMER</th>
                      <th>AMOUNT</th>
                      <th>STATUS</th>
                    </tr>
                  </thead>

                  <tbody>
                    {transactions
                      .slice(0, 5)
                      .map((transaction) => (
                        <tr
                          key={
                            transaction.transactionCode
                          }
                          className="border-b border-[#E4EBF8]"
                        >
                          <td className="py-4 text-[#8293B5]">
                            {formatDate(
                              transaction.createdAt,
                            )}
                          </td>

                          <td>
                            <strong className="block text-[#061B3A]">
                              {
                                transaction.events
                                  .title
                              }
                            </strong>

                            <span className="text-[#8293B5]">
                              {
                                transaction.users
                                  .username
                              }
                            </span>
                          </td>

                          <td className="font-semibold text-[#061B3A]">
                            {rupiah(
                              Number(
                                transaction.finalAmount,
                              ),
                            )}
                          </td>

                          <td>
                            <span
                              className={`rounded-full px-2 py-1 text-[10px] font-bold ${
                                transaction.status === 'PAID'
                                  ? 'bg-green-100 text-green-700'
                                  : transaction.status ===
                                        'WAITING_FOR_PAYMENT' ||
                                      transaction.status ===
                                        'WAITING_FOR_CONFIRMATION'
                                    ? 'bg-amber-100 text-amber-700'
                                    : 'bg-red-100 text-red-600'
                              }`}
                            >
                              {transaction.status.replaceAll(
                                '_',
                                ' ',
                              )}
                            </span>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                icon={CreditCard}
                title="No Transactions Yet"
                description="Recent ticket transactions will be listed here."
              />
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}

export default withAuthGuard(
  OrganizerDashboardPage,
  ['EO'],
);
