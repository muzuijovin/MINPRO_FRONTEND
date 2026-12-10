
'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { axiosInstance } from '@/lib/axios-instance.lib';
import {
  Search,
  ChevronRight,
  ChevronLeft,
  Zap,
  Monitor,
  Music2,
  FileText,
  ReceiptText,
} from 'lucide-react';

type TransactionStatus =
  | 'WAITING_FOR_PAYMENT'
  | 'WAITING_FOR_CONFIRMATION'
  | 'PAID'
  | 'REJECTED'
  | 'EXPIRED'
  | 'CANCELLED';

type EventIcon = 'running' | 'tech' | 'music' | 'creative';
type FilterValue = 'ALL' | TransactionStatus;

interface Transaction {
  id: string;
  code: string;
  date: string;
  eventName: string;
  eventCategory: string;
  eventIcon: EventIcon;
  customerName: string;
  customerEmail: string;
  quantity: number;
  amount: number;
  status: TransactionStatus;
}

type BackendTransaction = {
  transactionCode: string;
  createdAt: string;
  quantity: number;
  finalAmount: string | number;
  status: TransactionStatus;
  events: {
    title: string;
    slug: string;
    categories?: {
      name: string;
    } | null;
  };
  users: {
    username: string;
    email: string;
  };
};

type OrganizerTransactionsResponse = {
  transactions: BackendTransaction[];
  totalTransactions: number;
};

type TransactionsApiResponse = {
  success: boolean;
  message: string;
  data: OrganizerTransactionsResponse;
};

const filters: { label: string; value: FilterValue }[] = [
  { label: 'All', value: 'ALL' },
  { label: 'Waiting for Payment', value: 'WAITING_FOR_PAYMENT' },
  { label: 'Waiting for Confirmation', value: 'WAITING_FOR_CONFIRMATION' },
  { label: 'Paid', value: 'PAID' },
  { label: 'Rejected', value: 'REJECTED' },
  { label: 'Expired', value: 'EXPIRED' },
  { label: 'Cancelled', value: 'CANCELLED' },
];

const statusLabels: Record<TransactionStatus, string> = {
  WAITING_FOR_PAYMENT: 'WAITING FOR PAYMENT',
  WAITING_FOR_CONFIRMATION: 'WAITING FOR CONFIRMATION',
  PAID: 'PAID',
  REJECTED: 'REJECTED',
  EXPIRED: 'EXPIRED',
  CANCELLED: 'CANCELLED',
};

const ITEMS_PER_PAGE = 4;

function formatRupiah(value: number) {
  return `Rp ${new Intl.NumberFormat('id-ID').format(value)}`;
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '-';
  }

  return date.toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// Mengambil transaksi asli milik EO dari backend.
async function getOrganizerTransactions(): Promise<Transaction[]> {
  const response = await axiosInstance.get<TransactionsApiResponse>(
    '/api/v1/organizer-dashboard/transactions',
  );

  // Backend mengembalikan:
  // { success, message, data: { transactions, totalTransactions } }
  const backendTransactions = response.data.data.transactions;

  // Pastikan data benar-benar berbentuk array.
  if (!Array.isArray(backendTransactions)) {
    throw new Error('Invalid transactions response from backend');
  }

  // Ubah data backend menjadi format yang digunakan tabel frontend.
  return backendTransactions.map((item) => ({
    id: item.transactionCode,
    code: item.transactionCode,
    date: formatDate(item.createdAt),
    eventName: item.events?.title ?? 'Unknown Event',
    eventCategory: item.events?.categories?.name ?? '',
    eventIcon: 'running' as EventIcon,
    customerName: item.users?.username ?? 'Unknown Customer',
    customerEmail: item.users?.email ?? '',
    quantity: item.quantity,
    amount: Number(item.finalAmount),
    status: item.status,
  }));
}

function EventIconBadge({ type }: { type: EventIcon }) {
  const styles: Record<EventIcon, string> = {
    running: 'bg-[#061B3A]',
    tech: 'bg-[#0D9488]',
    music: 'bg-[#FF6259]',
    creative: 'bg-[#5845E8]',
  };

  const icons = {
    running: <Zap size={16} strokeWidth={2} />,
    tech: <Monitor size={16} strokeWidth={2} />,
    music: <Music2 size={16} strokeWidth={2} />,
    creative: <FileText size={16} strokeWidth={2} />,
  };

  return (
    <div
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white ${styles[type]}`}
    >
      {icons[type]}
    </div>
  );
}

function StatusBadge({ status }: { status: TransactionStatus }) {
  const styles: Record<TransactionStatus, string> = {
    WAITING_FOR_CONFIRMATION:
      'border-[#FCD77D] bg-[#FFFBEB] text-[#F97316]',
    WAITING_FOR_PAYMENT:
      'border-[#BFDBFE] bg-[#EFF6FF] text-[#3B82F6]',
    PAID: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#10B981]',
    REJECTED: 'border-[#FECDD3] bg-[#FFF1F2] text-[#F43F5E]',
    EXPIRED: 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]',
    CANCELLED: 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]',
  };

  return (
    <span
      className={`inline-flex max-w-[132px] items-center justify-center rounded-full border px-3 py-1 text-center text-[11px] font-semibold leading-[14px] ${styles[status]}`}
    >
      {statusLabels[status]}
    </span>
  );
}

function FilterButton({
  label,
  value,
  activeFilter,
  count,
  onClick,
}: {
  label: string;
  value: FilterValue;
  activeFilter: FilterValue;
  count: number;
  onClick: () => void;
}) {
  const isActive = activeFilter === value;
  const isAll = value === 'ALL';
  const isConfirmation = value === 'WAITING_FOR_CONFIRMATION';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isActive}
      className={[
        'inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded-lg px-3',
        'text-[12px] leading-4 transition-colors',
        isActive && isAll
          ? 'border border-[#FFCEB5] bg-[#FFF3EC] font-semibold text-[#FF6B1A]'
          : isActive && isConfirmation
            ? 'border border-[#FCD77D] bg-[#FFFBEB] font-semibold text-[#C56A16]'
            : isActive
              ? 'border border-[#FFCEB5] bg-[#FFF3EC] font-semibold text-[#FF6B1A]'
              : 'border border-transparent bg-transparent font-medium text-[#71809B] hover:bg-[#F6F8FF]',
      ].join(' ')}
    >
      <span>{label}</span>

      {(isAll || (isConfirmation && count > 0)) && (
        <span
          className={[
            'flex h-[16px] min-w-[16px] items-center justify-center rounded-[5px] px-1',
            'text-[10px] font-bold leading-[14px]',
            isAll && isActive
              ? 'bg-[#FF6B1A] text-white'
              : isConfirmation
                ? 'bg-[#F59E0B] text-white'
                : 'bg-[#EDF2FF] text-[#4D5E81]',
          ].join(' ')}
        >
          {count}
        </span>
      )}
    </button>
  );
}

function NoTransactionsYet() {
  return (
    <div className="mt-6 flex min-h-[291.4px] w-full flex-col items-center justify-center gap-[7.4px] rounded-[16px] border border-[#E9EFFB] bg-[#F8FAFC]/50 px-6 py-4">
      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[16px] border border-[#DBEAFE] bg-[#EFF6FF] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]">
        <ReceiptText
          size={32}
          strokeWidth={1.8}
          className="text-[#2563EB]"
        />
      </div>

      <h3 className="w-full text-center text-[20px] font-bold leading-[28px] tracking-[-0.5px] text-[#061B3A]">
        No Transactions Yet
      </h3>

      <p className="w-full max-w-[448px] text-center text-[14px] leading-[22.8px] text-[#64748B]">
        Transactions for your events will appear here once customers start
        purchasing tickets.
      </p>
    </div>
  );
}

function NoTransactionsFound() {
  return (
    <div className="mt-6 flex min-h-[220px] flex-col items-center justify-center rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC]/50 px-6 py-10 text-center">
      <Search size={28} className="mb-4 text-[#94A3B8]" />

      <h3 className="text-[16px] font-bold text-[#061B3A]">
        No Transactions Found
      </h3>

      <p className="mt-2 text-[12px] text-[#94A3B8]">
        No transactions match your current search or filter.
      </p>
    </div>
  );
}

export default function TransactionsPage() {
  const router = useRouter();

  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterValue>('ALL');
  const [currentPage, setCurrentPage] = useState(1);

  // React Query mengambil array transaksi dari fungsi API.
  const {
  data,
  isLoading,
  isError,
  refetch,
} = useQuery({
  queryKey: ['organizer-dashboard-transactions'],
  queryFn: getOrganizerTransactions,
});

const transactions: Transaction[] = Array.isArray(data)
  ? data
  : [];

  // Filter hanya dijalankan terhadap array.
  const filteredTransactions = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return transactions.filter((transaction) => {
      const matchesFilter =
        activeFilter === 'ALL' || transaction.status === activeFilter;

      const matchesSearch =
        keyword.length === 0 ||
        transaction.code.toLowerCase().includes(keyword) ||
        transaction.customerName.toLowerCase().includes(keyword) ||
        transaction.customerEmail.toLowerCase().includes(keyword) ||
        transaction.eventName.toLowerCase().includes(keyword);

      return matchesFilter && matchesSearch;
    });
  }, [transactions, search, activeFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTransactions.length / ITEMS_PER_PAGE),
  );

  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * ITEMS_PER_PAGE;

  const paginatedTransactions = filteredTransactions.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE,
  );

  const firstItem =
    filteredTransactions.length === 0 ? 0 : startIndex + 1;

  const lastItem = Math.min(
    startIndex + ITEMS_PER_PAGE,
    filteredTransactions.length,
  );

  const confirmationCount = transactions.filter(
    (transaction) => transaction.status === 'WAITING_FOR_CONFIRMATION',
  ).length;

  const isEmpty = transactions.length === 0;

  return (
    <section
      className="w-full min-w-0 rounded-[16px] border border-[#E2E8F0] bg-white px-6 py-7 shadow-[0_1px_2px_0_rgba(6,27,58,0.03)]"
      style={{
        fontFamily: '"Plus Jakarta Sans", sans-serif',
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#EEF2F7] pb-5">
        <div className="space-y-1">
          <h1 className="text-[18px] font-bold leading-[26px] tracking-[-0.3px] text-[#061B3A]">
            Transaction Management
          </h1>

          <p className="text-[12px] font-normal leading-[18px] text-[#94A3B8]">
            View transactions and review payment proofs.
          </p>
        </div>

        <p className="pt-2 text-[11px] leading-[16px] text-[#94A3B8]">
          Total Recorded:{' '}
          <span className="font-bold text-[#061B3A]">
            {transactions.length} items
          </span>
        </p>
      </div>

      <div className="mt-6">
        <div className="relative w-full">
          <Search
            size={17}
            strokeWidth={2}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#94A3B8]"
          />

          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setCurrentPage(1);
            }}
            placeholder="Search transaction code or customer..."
            aria-label="Search transactions"
            className="h-[44px] w-full rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] pl-11 pr-4 text-[12px] font-normal text-[#061B3A] outline-none transition-colors placeholder:text-[#8491A7] focus:border-[#FF6B1A] focus:bg-white focus:ring-2 focus:ring-[#FF6B1A]/10"
          />
        </div>

        <div className="mt-4 flex w-full items-center gap-2 overflow-x-auto pb-1">
          {filters.map((filter) => (
            <FilterButton
              key={filter.value}
              label={filter.label}
              value={filter.value}
              activeFilter={activeFilter}
              count={
                filter.value === 'ALL'
                  ? transactions.length
                  : filter.value === 'WAITING_FOR_CONFIRMATION'
                    ? confirmationCount
                    : 0
              }
              onClick={() => {
                setActiveFilter(filter.value);
                setCurrentPage(1);
              }}
            />
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="mt-6 flex min-h-[291px] items-center justify-center rounded-xl border border-[#E9EFFB] bg-[#F8FAFC]/50">
          <p className="text-sm text-[#64748B]">
            Loading transactions...
          </p>
        </div>
      ) : isError ? (
        <div className="mt-6 flex min-h-[291px] flex-col items-center justify-center gap-4 rounded-xl border border-[#E9EFFB] bg-[#F8FAFC]/50">
          <p className="text-sm font-medium text-red-600">
            Failed to load transactions from backend.
          </p>

          <button
            type="button"
            onClick={() => void refetch()}
            className="rounded-lg bg-[#FF6B1A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#EA5A0C]"
          >
            Try Again
          </button>
        </div>
      ) : isEmpty ? (
        <NoTransactionsYet />
      ) : filteredTransactions.length === 0 ? (
        <NoTransactionsFound />
      ) : (
        <>
          <div className="mt-6 w-full overflow-x-auto rounded-[12px] border border-[#E2E8F0]">
            <table className="w-full min-w-[920px] table-fixed border-collapse text-left">
              <colgroup>
                <col className="w-[16%]" />
                <col className="w-[20%]" />
                <col className="w-[21%]" />
                <col className="w-[13%]" />
                <col className="w-[15%]" />
                <col className="w-[15%]" />
              </colgroup>

              <thead className="bg-[#F8FAFC]">
                <tr className="h-[48px] border-b border-[#E2E8F0]">
                  {[
                    'TRANSACTION CODE',
                    'EVENT',
                    'CUSTOMER',
                    'AMOUNT',
                    'STATUS',
                    'ACTIONS',
                  ].map((heading, index) => (
                    <th
                      key={heading}
                      scope="col"
                      className={`px-4 text-[11px] font-bold leading-4 text-[#94A3B8] ${
                        index === 5 ? 'text-right' : 'text-left'
                      }`}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {paginatedTransactions.map((transaction) => (
                  <tr
                    key={transaction.id}
                    className="h-[116px] border-b border-[#EDF2F7] bg-white last:border-b-0 hover:bg-[#FCFDFF]"
                  >
                    <td className="px-4 py-4 align-middle">
                      <div className="space-y-1">
                        <p className="break-all font-mono text-[11px] font-bold leading-4 text-[#061B3A]">
                          {transaction.code}
                        </p>

                        <p className="text-[11px] leading-[16px] text-[#94A3B8]">
                          {transaction.date}
                        </p>
                      </div>
                    </td>

                    <td className="px-4 py-4 align-middle">
                      <div className="flex items-center gap-3">
                        <EventIconBadge type={transaction.eventIcon} />

                        <div className="min-w-0">
                          <p className="text-[13px] font-bold leading-[18px] text-[#061B3A]">
                            {transaction.eventName}
                          </p>

                          {transaction.eventCategory && (
                            <p className="mt-1 text-[11px] font-normal leading-[17px] text-[#94A3B8]">
                              {transaction.eventCategory}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-4 align-middle">
                      <div className="min-w-0 space-y-1">
                        <p className="text-[13px] font-bold leading-[18px] text-[#061B3A]">
                          {transaction.customerName}
                        </p>

                        <p className="break-all text-[11px] leading-[16px] text-[#94A3B8]">
                          {transaction.customerEmail}
                          {' • '}
                          {transaction.quantity}{' '}
                          {transaction.quantity === 1
                            ? 'ticket'
                            : 'tickets'}
                        </p>
                      </div>
                    </td>

                    <td className="px-4 py-4 align-middle">
                      <span className="whitespace-nowrap text-[13px] font-bold leading-[20px] text-[#061B3A]">
                        {formatRupiah(transaction.amount)}
                      </span>
                    </td>

                    <td className="px-4 py-4 align-middle">
                      <StatusBadge status={transaction.status} />
                    </td>

                    <td className="px-4 py-4 text-right align-middle">
                      <button
                        type="button"
                        onClick={() =>
                          router.push(
                            `/organizer-preview/transactions/${encodeURIComponent(
                              transaction.code,
                            )}`,
                          )
                        }
                        className="inline-flex h-[32px] items-center justify-center gap-1.5 whitespace-nowrap rounded-[8px] border border-[#E2E8F0] bg-white px-3 text-[12px] font-semibold leading-4 text-[#061B3A] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] transition-colors hover:border-[#FF6B1A] hover:text-[#FF6B1A]"
                      >
                        View Details
                        <ChevronRight
                          size={14}
                          strokeWidth={1.8}
                          className="text-[#94A3B8]"
                        />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-7 flex min-h-[32px] flex-wrap items-center justify-between gap-4">
            <p className="text-[12px] font-normal leading-[16px] text-[#4D5E81]">
              Showing{' '}
              <span className="font-bold text-[#061B3A]">
                {firstItem}–{lastItem}
              </span>{' '}
              of{' '}
              <span className="font-bold text-[#061B3A]">
                {filteredTransactions.length}
              </span>{' '}
              transactions
            </p>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage === 1}
                onClick={() => setCurrentPage(safePage - 1)}
                className="inline-flex h-[30px] items-center justify-center gap-1 rounded-[8px] border border-[#E2E8F0] bg-white px-3 text-[12px] font-medium leading-[16px] text-[#94A3B8] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronLeft size={12} />
                Previous
              </button>

              {Array.from(
                { length: totalPages },
                (_, index) => index + 1,
              ).map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  aria-current={
                    page === safePage ? 'page' : undefined
                  }
                  className={
                    page === safePage
                      ? 'flex h-[32px] w-[32px] items-center justify-center rounded-[8px] bg-[#FF6B1A] text-[12px] font-bold leading-[16px] text-white shadow-[0_1px_2px_0_rgba(255,107,26,0.3)]'
                      : 'flex h-[32px] w-[32px] items-center justify-center rounded-[8px] border border-[#E2E8F0] bg-white text-[12px] font-medium text-[#4D5E81] hover:bg-[#F8FAFC]'
                  }
                >
                  {page}
                </button>
              ))}

              <button
                type="button"
                disabled={safePage === totalPages}
                onClick={() => setCurrentPage(safePage + 1)}
                className="inline-flex h-[30px] items-center justify-center gap-1 rounded-[8px] border border-[#E2E8F0] bg-white px-3 text-[12px] font-medium leading-[16px] text-[#94A3B8] shadow-[0_1px_2px_0_rgba(0,0,0,0.05)] hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
                <ChevronRight size={12} />
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
