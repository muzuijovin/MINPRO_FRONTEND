import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { axiosInstance } from '@/lib/axios-instance.lib';
import { ApiResponse } from '@/types/api-response.type';
import {
  BankAccount,
  OrganizerTransactionListItem,
  PaymentDecision,
  Transaction,
  TransactionDetail,
  TransactionListItem,
  TransactionListMeta,
  TransactionStatus,
} from '@/types/transaction.type';
import { ACTIVE_TRANSACTION_STATUSES } from '../constants/transactionStatus';

export const TRANSACTIONS_PER_PAGE = 10;

export type TransactionListFilters = {
  page: number;
  search: string;
  status: TransactionStatus | '';
};

type ListResponse<T> = ApiResponse<T[]> & {
  meta: TransactionListMeta;
};

const listParams = (filters: TransactionListFilters) => ({
  page: filters.page,
  limit: TRANSACTIONS_PER_PAGE,
  search: filters.search || undefined,
  status: filters.status || undefined,
});

// Rekening tujuan transfer milik EO event ini
export function useBankAccountsByEvent(eventId?: string) {
  return useQuery({
    queryKey: ['bank-accounts', 'event', eventId],
    queryFn: async () => {
      const res = await axiosInstance.get<ApiResponse<BankAccount[]>>(
        `/api/v1/bank-accounts/events/${eventId}`,
      );
      return res?.data?.data;
    },
    enabled: !!eventId,
  });
}

export type CheckoutPayload = {
  eventId: string;
  bankAccountId: string;
  quantity: number;
  eventVoucherId: string | null;
  userCouponId?: string | null;
  pointUsed: number;
};

// POST /api/v1/transactions
// Harga final dihitung ulang di backend
export function useCheckout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CheckoutPayload) => {
      const res = await axiosInstance.post<ApiResponse<Transaction>>(
        '/api/v1/transactions',
        payload,
      );

      return res?.data?.data;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['transactions'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['customer', 'coupons'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['customer', 'points'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['auth', 'me'],
        }),
      ]);
    },
  });
}

// Transaksi aktif customer pada satu event
export function useActiveEventTransaction(
  eventId: string | undefined,
  enabled: boolean,
) {
  return useQuery({
    queryKey: ['transactions', 'mine', 'event', eventId],
    queryFn: async () => {
      const res = await axiosInstance.get<ListResponse<TransactionListItem>>(
        '/api/v1/transactions',
        {
          params: { eventId, limit: 20 },
        },
      );

      return (
        res?.data?.data?.find((trx) =>
          ACTIVE_TRANSACTION_STATUSES.includes(trx.status),
        ) ?? null
      );
    },
    enabled: !!eventId && enabled,
  });
}

// GET /api/v1/transactions
// Riwayat transaksi customer
export function useMyTransactions(filters: TransactionListFilters) {
  return useQuery({
    queryKey: ['transactions', 'mine', filters],
    queryFn: async () => {
      const res = await axiosInstance.get<ListResponse<TransactionListItem>>(
        '/api/v1/transactions',
        {
          params: listParams(filters),
        },
      );

      return {
        transactions: res?.data?.data,
        meta: res?.data?.meta,
      };
    },
    placeholderData: keepPreviousData,
  });
}

// GET /api/v1/transactions/organizer
// Transaksi dari semua event milik EO
export function useOrganizerTransactions(filters: TransactionListFilters) {
  return useQuery({
    queryKey: ['transactions', 'organizer', filters],
    queryFn: async () => {
      const res = await axiosInstance.get<
        ListResponse<OrganizerTransactionListItem>
      >('/api/v1/transactions/organizer', {
        params: listParams(filters),
      });

      return {
        transactions: res?.data?.data,
        meta: res?.data?.meta,
      };
    },
    placeholderData: keepPreviousData,
  });
}

// GET /api/v1/transactions/:id
// Detail transaksi customer dan EO
export function useTransactionDetail(id: string) {
  return useQuery({
    queryKey: ['transactions', 'detail', id],
    queryFn: async () => {
      const res = await axiosInstance.get<ApiResponse<TransactionDetail>>(
        `/api/v1/transactions/${id}`,
      );

      return res?.data?.data;
    },
    enabled: !!id,
    retry: false,
  });
}

// PATCH /api/v1/transactions/:id/payment-proof
// Upload bukti pembayaran menggunakan multipart
export function useUploadPaymentProof(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();

      formData.append('paymentProof', file);

      await axiosInstance.patch(
        `/api/v1/transactions/${id}/payment-proof`,
        formData,
      );
    },
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['transactions'],
      }),
  });
}

// PATCH /api/v1/transactions/:id/cancel
// Customer membatalkan pesanan secara manual
export function useCancelTransaction(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const res = await axiosInstance.patch<ApiResponse<TransactionDetail>>(
        `/api/v1/transactions/${id}/cancel`,
      );

      return res?.data?.data;
    },
    onSuccess: async (transaction) => {
      if (transaction) {
        queryClient.setQueryData(['transactions', 'detail', id], transaction);
      }

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['transactions'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['customer', 'coupons'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['customer', 'points'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['auth', 'me'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['events'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['notifications'],
        }),
      ]);
    },
  });
}

// PATCH /api/v1/transactions/:id/confirm
// EO menerima atau menolak pembayaran
export function useConfirmPayment(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (decision: PaymentDecision) => {
      await axiosInstance.patch(`/api/v1/transactions/${id}/confirm`, {
        decision,
      });
    },
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['transactions'],
      }),
  });
}
