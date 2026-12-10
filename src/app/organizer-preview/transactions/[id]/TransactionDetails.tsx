
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { ArrowLeft, ExternalLink, Check, X, ZoomIn } from "lucide-react";
import { axiosInstance } from "@/lib/axios-instance.lib";

type TransactionStatus =
  | "WAITING_FOR_PAYMENT"
  | "WAITING_FOR_CONFIRMATION"
  | "PAID"
  | "REJECTED"
  | "EXPIRED"
  | "CANCELLED";

type PaymentAction = "accept" | "reject";

type PaymentProof = {
  id?: string;
  storagePath?: string | null;
  imageUrl?: string | null;
  url?: string | null;
  uploadedAt?: string | null;
};

type BackendTransaction = {
  transactionCode: string;
  createdAt: string;
  status: TransactionStatus;
  quantity: number;
  ticketPrice: string | number;
  subtotal: string | number;
  voucherDiscount: string | number;
  couponDiscount: string | number;
  pointDiscount: string | number;
  finalAmount: string | number;
  submittedProofAt?: string | null;
  events?: {
    title?: string;
    categories?: { name?: string } | null;
  } | null;
  users?: {
    username?: string;
    email?: string;
    customerProfile?: { fullname?: string | null } | null;
  } | null;
  paymentProofs?: PaymentProof[];
};

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

const rupiah = (value: number) =>
  `Rp ${value.toLocaleString("id-ID")}`;

const numberValue = (
  value: number | string | null | undefined
) => Number(value ?? 0);

const formatDate = (value?: string | null) =>
  value
    ? new Date(value).toLocaleString("id-ID", {
        timeZone: "Asia/Jakarta",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Not available";

const statusLabel = (status: TransactionStatus) =>
  status.replaceAll("_", " ");

const statusClass = (status: TransactionStatus) => {
  if (status === "PAID")
    return "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]";

  if (status === "REJECTED")
    return "border-[#FDA4AF] bg-[#FFF1F2] text-[#E11D48]";

  if (status === "WAITING_FOR_CONFIRMATION")
    return "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]";

  return "border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]";
};

async function fetchTransaction(
  transactionCode: string
): Promise<BackendTransaction> {
  const response = await axiosInstance.get<
    ApiResponse<{ transaction: BackendTransaction }>
  >(
    `/api/v1/organizer-dashboard/transactions/${encodeURIComponent(
      transactionCode
    )}`
  );

  return response.data.data.transaction;
}

function resolveProofUrl(proof?: PaymentProof): string | null {
  const raw = proof?.imageUrl || proof?.url || proof?.storagePath;

  if (!raw) return null;

  if (/^https?:\/\//i.test(raw)) return raw;

  if (raw.startsWith("/")) {
    const base =
      axiosInstance.defaults.baseURL || "http://localhost:8000";

    return `${base.replace(/\/$/, "")}${raw}`;
  }

  return null;
}

function DetailField({
  label,
  value,
  secondary,
}: {
  label: string;
  value: string;
  secondary?: string;
}) {
  return (
    <div className="border-b border-[#F1F5F9] pb-4 last:border-b-0 last:pb-0">
      <p className="mb-1 text-xs font-medium uppercase tracking-[1.2px] text-[#94A3B8]">
        {label}
      </p>
      <p className="text-sm font-bold leading-5 text-[#061B3A]">
        {value}
      </p>
      {secondary && (
        <p className="mt-0.5 text-xs leading-4 text-[#94A3B8]">
          {secondary}
        </p>
      )}
    </div>
  );
}

function BreakdownRow({
  label,
  amount,
  strong = false,
}: {
  label: string;
  amount: number;
  strong?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 ${
        strong ? "font-bold text-[#061B3A]" : "text-[#94A3B8]"
      }`}
    >
      <span>{label}</span>
      <span
        className={
          strong ? "text-[#061B3A]" : "text-[#64748B]"
        }
      >
        {amount < 0
          ? `- ${rupiah(-amount)}`
          : rupiah(amount)}
      </span>
    </div>
  );
}

function PaymentConfirmationModal({
  action,
  onClose,
  onConfirm,
  isLoading,
}: {
  action: PaymentAction;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  isLoading: boolean;
}) {
  const isAccept = action === "accept";

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isLoading) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => window.removeEventListener("keydown", handleEscape);
  }, [isLoading, onClose]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-[#061B3A]/60 backdrop-blur-[8px]"
        onClick={() => !isLoading && onClose()}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="payment-modal-title"
        aria-describedby="payment-modal-description"
        className="relative z-10 flex w-full max-w-[448px] flex-col items-center gap-[8px] rounded-[16px] border border-[#F1F5F9] bg-white p-[24px] shadow-[0_25px_50px_-12px_rgba(0,0,0,0.25)]"
      >
        <div
          className={`flex h-[48px] w-[48px] shrink-0 items-center justify-center rounded-full ${
            isAccept ? "bg-[#FFF7ED]" : "bg-[#FEF2F2]"
          }`}
        >
          {isAccept ? (
            <Check
              size={24}
              strokeWidth={2}
              className="text-[#FF6B1A]"
            />
          ) : (
            <X
              size={24}
              strokeWidth={2}
              className="text-[#DC2626]"
            />
          )}
        </div>

        <div className="flex min-h-[36px] w-full items-center justify-center pb-[8px]">
          <h2
            id="payment-modal-title"
            className="text-center text-[20px] font-bold leading-[28px] text-[#061B3A]"
          >
            {isAccept ? "Accept Payment?" : "Reject Payment?"}
          </h2>
        </div>

        <p
          id="payment-modal-description"
          className="text-center text-[14px] leading-[20px] text-[#64748B]"
        >
          {isAccept
            ? "Are you sure you want to accept this payment?"
            : "Are you sure you want to reject this payment?"}
        </p>

        <div className="flex w-full items-center gap-[12px] pt-[16px]">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="flex h-[42px] min-w-0 flex-1 items-center justify-center rounded-[12px] border border-[#E2E8F0] bg-white px-[16px] text-[14px] font-medium text-[#475569] hover:bg-[#F8FAFC] disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={() => void onConfirm()}
            disabled={isLoading}
            className={`flex h-[40px] min-w-0 flex-1 items-center justify-center rounded-[12px] px-[16px] text-[14px] font-medium text-white disabled:opacity-50 ${
              isAccept
                ? "bg-[#FF6B1A] hover:bg-[#EA5A0C]"
                : "bg-[#DC2626] hover:bg-[#B91C1C]"
            }`}
          >
            {isLoading
              ? "Processing..."
              : isAccept
                ? "Accept Payment"
                : "Reject Payment"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function TransactionInformationPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const transactionCode = params.id;

  const [proofOpen, setProofOpen] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [modalAction, setModalAction] =
    useState<PaymentAction | null>(null);

  const {
    data: transaction,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: [
      "organizer-dashboard-transaction-detail",
      transactionCode,
    ],
    queryFn: () => fetchTransaction(transactionCode),
    enabled: !!transactionCode,
    retry: false,
  });

  const confirmation = useMutation({
    mutationFn: async (decision: "ACCEPTED" | "REJECTED") => {
      await axiosInstance.patch(
        `/api/v1/organizer-dashboard/transactions/${encodeURIComponent(
          transactionCode
        )}/confirm`,
        { decision }
      );
    },

    onSuccess: async (_data, decision) => {
      setModalAction(null);
      setError("");
      setSuccess(
        decision === "ACCEPTED"
          ? "Payment accepted successfully."
          : "Payment rejected successfully."
      );

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: [
            "organizer-dashboard-transaction-detail",
            transactionCode,
          ],
        }),
        queryClient.invalidateQueries({
          queryKey: ["organizer-dashboard-transactions"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["organizer-dashboard"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["organizer-dashboard-events"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["events"],
        }),
      ]);
    },

    onError: (cause) => {
      setModalAction(null);
      setError(
        axios.isAxiosError(cause)
          ? cause.response?.data?.message || cause.message
          : "Proses pembayaran gagal. Silakan coba lagi."
      );
    },
  });

  const handlePaymentConfirmation = async () => {
    if (
      !modalAction ||
      confirmation.isPending ||
      transaction?.status !== "WAITING_FOR_CONFIRMATION"
    ) {
      return;
    }

    setError("");
    setSuccess("");

    await confirmation
      .mutateAsync(
        modalAction === "accept" ? "ACCEPTED" : "REJECTED"
      )
      .catch(() => undefined);
  };

  if (isLoading) {
    return (
      <main className="min-h-screen bg-[#F5F7FF] p-8 text-sm text-[#64748B]">
        Loading transaction details...
      </main>
    );
  }

  if (isError || !transaction) {
    return (
      <main className="min-h-screen bg-[#F5F7FF] p-8 text-[#061B3A]">
        <div className="mx-auto max-w-[976px] rounded-2xl border border-[#E9EFFB] bg-white p-6">
          <h1 className="text-lg font-bold">
            Transaction details could not be loaded.
          </h1>

          <p className="mt-2 text-sm text-[#64748B]">
            Please check the transaction code or your backend connection.
          </p>

          <div className="mt-5 flex gap-3">
            <button
              onClick={() =>
                router.push("/organizer-preview/transactions")
              }
              className="rounded-lg border px-4 py-2 text-sm"
            >
              Back to Transactions
            </button>

            <button
              onClick={() => void refetch()}
              className="rounded-lg bg-[#FF6B1A] px-4 py-2 text-sm text-white"
            >
              Retry
            </button>
          </div>
        </div>
      </main>
    );
  }

  const proof = transaction.paymentProofs?.find(
    (item) => !!(item.imageUrl || item.url || item.storagePath)
  );

  const proofUrl = resolveProofUrl(proof);
  const canConfirm =
    transaction.status === "WAITING_FOR_CONFIRMATION";

  return (
    <main className="min-w-0 bg-[#F5F7FF] px-6 py-8 font-['Plus_Jakarta_Sans',sans-serif] text-[#061B3A] lg:px-8">
      <div className="mx-auto flex w-full max-w-[976px] flex-col gap-6">
        <div>
          <button
            type="button"
            onClick={() =>
              router.push("/organizer-preview/transactions")
            }
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#E9EFFB] bg-white px-4 text-xs font-semibold text-[#061B3A] hover:bg-[#F8FAFF]"
          >
            <ArrowLeft size={16} />
            Back to Transactions
          </button>
        </div>

        <section className="rounded-2xl border border-[#E9EFFB] bg-white p-6 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-3 border-b border-[#F1F5F9] pb-4">
            <div>
              <h1 className="text-lg font-bold leading-7">
                Transaction Information
              </h1>
              <p className="text-xs leading-4 text-[#94A3B8]">
                View transaction and payment details.
              </p>
            </div>

            <span
              className={`rounded-full border px-3 py-1 text-[10px] font-extrabold tracking-[0.4px] ${statusClass(
                transaction.status
              )}`}
            >
              {statusLabel(transaction.status)}
            </span>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="flex flex-col gap-4">
              <DetailField
                label="Transaction Code"
                value={transaction.transactionCode}
              />
              <DetailField
                label="Transaction Date"
                value={formatDate(transaction.createdAt)}
              />
              <DetailField
                label="Event"
                value={transaction.events?.title || "Not available"}
                secondary={transaction.events?.categories?.name}
              />
              <DetailField
                label="Customer"
                value={
                  transaction.users?.customerProfile?.fullname ||
                  transaction.users?.username ||
                  "Not available"
                }
              />
              <DetailField
                label="Customer Email"
                value={transaction.users?.email || "Not available"}
              />
              <DetailField
                label="Ticket Quantity"
                value={`${transaction.quantity} ticket${
                  transaction.quantity > 1 ? "s" : ""
                }`}
              />
            </div>

            <div className="rounded-xl border border-[#F1F5F9] bg-[#FAFCFF] p-5 text-xs">
              <div className="flex flex-col gap-4">
                <BreakdownRow
                  label="Ticket Price"
                  amount={numberValue(transaction.ticketPrice)}
                  strong
                />
                <BreakdownRow
                  label="Subtotal"
                  amount={numberValue(transaction.subtotal)}
                  strong
                />
                <BreakdownRow
                  label="Voucher Discount"
                  amount={-numberValue(transaction.voucherDiscount)}
                />
                <BreakdownRow
                  label="Coupon Discount"
                  amount={-numberValue(transaction.couponDiscount)}
                />
                <BreakdownRow
                  label="Points Discount"
                  amount={-numberValue(transaction.pointDiscount)}
                />
              </div>

              <div className="mt-5 flex items-end justify-between gap-3 border-t border-[#E9EFFB] pt-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[1.2px] text-[#94A3B8]">
                    Total Payment
                  </p>
                  <p className="mt-1 text-xl font-extrabold text-[#061B3A]">
                    {rupiah(numberValue(transaction.finalAmount))}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-[10px] text-[#94A3B8]">
                    Status
                  </p>
                  <p
                    className={`text-[10px] font-extrabold ${
                      transaction.status === "PAID"
                        ? "text-[#047857]"
                        : transaction.status === "REJECTED"
                          ? "text-[#E11D48]"
                          : "text-[#C56A18]"
                    }`}
                  >
                    {statusLabel(transaction.status)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-[#E9EFFB] bg-white p-6 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]">
          <div className="border-b border-[#F1F5F9] pb-4">
            <h2 className="text-lg font-bold leading-7">
              Payment Proof
            </h2>
            <p className="text-xs leading-4 text-[#94A3B8]">
              View the customer&apos;s payment proof.
            </p>
          </div>

          <div className="my-4 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="inline-flex items-center gap-2 text-[#64748B]">
              <span
                className={`h-2 w-2 rounded-full ${
                  transaction.submittedProofAt
                    ? "bg-[#10B981]"
                    : "bg-[#94A3B8]"
                }`}
              />
              {transaction.submittedProofAt
                ? `Submitted on ${formatDate(
                    transaction.submittedProofAt
                  )}`
                : "No payment proof submitted"}
            </span>

            {proofUrl && (
              <button
                type="button"
                onClick={() => setProofOpen(true)}
                className="inline-flex items-center gap-1 font-semibold text-[#FF6B1A] hover:underline"
              >
                View Full Image
                <ExternalLink size={13} />
              </button>
            )}
          </div>

          <div className="relative flex min-h-[250px] items-center justify-center overflow-hidden rounded-xl border border-[#DEE9FC] bg-[#F7FAFF] p-5">
            {proofUrl ? (
              <img
                src={proofUrl}
                alt="Bukti pembayaran pelanggan"
                className="max-h-[340px] max-w-full rounded-lg object-contain"
              />
            ) : (
              <p className="text-center text-sm text-[#64748B]">
                Bukti pembayaran belum tersedia atau URL gambar
                belum diberikan oleh backend.
              </p>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-[#E9EFFB] bg-white p-6 shadow-[0_1px_2px_0_rgba(0,0,0,0.05)]">
          <div className="border-b border-[#F1F5F9] pb-4">
            <h2 className="text-lg font-bold leading-7">
              Payment Confirmation
            </h2>
            <p className="text-xs leading-4 text-[#94A3B8]">
              Review and confirm the customer&apos;s payment.
            </p>
          </div>

          {error && (
            <p
              role="alert"
              className="mt-3 text-xs font-semibold text-[#E11D48]"
            >
              {error}
            </p>
          )}

          {success && (
            <p
              role="status"
              className="mt-3 text-xs font-semibold text-[#047857]"
            >
              {success}
            </p>
          )}

          {!canConfirm && (
            <p className="mt-3 text-xs text-[#64748B]">
              This transaction is{" "}
              {statusLabel(transaction.status).toLowerCase()} and
              cannot be confirmed.
            </p>
          )}

          <div className="flex min-h-[46px] flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="button"
              disabled={!canConfirm || confirmation.isPending}
              onClick={() => {
                setError("");
                setModalAction("reject");
              }}
              className="inline-flex h-[38px] items-center justify-center gap-2 rounded-xl border border-[#FDA4AF] bg-white px-5 text-xs font-semibold text-[#E11D48] hover:bg-[#FFF1F2] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X size={16} />
              Reject Payment
            </button>

            <button
              type="button"
              disabled={!canConfirm || confirmation.isPending}
              onClick={() => {
                setError("");
                setModalAction("accept");
              }}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-[#FF6B1A] px-5 text-xs font-bold text-white hover:bg-[#ED5D0D] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Check size={16} />
              Accept Payment
            </button>
          </div>
        </section>
      </div>

      {proofOpen && proofUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Payment proof"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#061B3A]/75 p-6"
          onClick={() => setProofOpen(false)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-3xl overflow-auto rounded-xl bg-white p-6"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setProofOpen(false)}
              aria-label="Close"
              className="absolute right-4 top-4 rounded-lg p-2 hover:bg-[#F1F5F9]"
            >
              <X size={20} />
            </button>

            <h3 className="mb-5 flex items-center gap-2 text-lg font-bold">
              <ZoomIn size={20} />
              Payment Proof
            </h3>

            <img
              src={proofUrl}
              alt="Full payment proof"
              className="mx-auto max-h-[70vh] max-w-full object-contain"
            />
          </div>
        </div>
      )}

      {modalAction && (
        <PaymentConfirmationModal
          action={modalAction}
          onClose={() =>
            !confirmation.isPending && setModalAction(null)
          }
          onConfirm={handlePaymentConfirmation}
          isLoading={confirmation.isPending}
        />
      )}
    </main>
  );
}
