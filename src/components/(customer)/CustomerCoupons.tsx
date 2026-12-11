'use client';

import { useQuery } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { axiosInstance } from '@/lib/axios-instance.lib';
import { useAuthStore } from '@/store/useAuthStore';

type Coupon = {
  id: string;
  code: string;
  discountPercentage: number | string;
  startAt: string;
  endAt: string;
  quota: number;
  isActive: boolean;
};

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

const COUPONS_API_URL = '/api/v1/coupons/customer';

const formatDate = (value: string) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
};

export default function CustomerCouponsPage() {
  const { role, isChecked } = useAuthStore();

  const {
    data: coupons = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['customer', 'coupons'],
    queryFn: async (): Promise<Coupon[]> => {
      const response =
        await axiosInstance.get<ApiResponse<Coupon[] | { coupons: Coupon[] }>>(
          COUPONS_API_URL,
        );

      const result = response.data.data;

      if (Array.isArray(result)) {
        return result;
      }

      if (Array.isArray(result?.coupons)) {
        return result.coupons;
      }

      throw new Error('Invalid coupons response format');
    },
    enabled: isChecked && role === 'CUSTOMER',
    retry: false,
  });

  const handleCopyCoupon = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success('Coupon code copied to clipboard.');
    } catch {
      toast.error('Failed to copy coupon code.');
    }
  };

  return (
    <div className="flex flex-col items-start w-full h-fit gap-y-6">
      <section className="flex flex-col items-start w-full h-fit gap-y-6">
        <div className="flex flex-row items-center justify-between w-full h-fit gap-x-4 pb-4 border-b border-[#D9E3F6]">
          <div className="flex flex-col items-start w-fit h-fit gap-y-1">
            <div className="flex flex-row items-center w-fit h-fit gap-x-2">
              <h2 className="font-sans font-bold text-xl leading-7 tracking-[-0.4px] text-[#061B3A]">
                System Reward Coupons
              </h2>

              <span className="px-2 py-1 rounded-full bg-[#DDF7EB] font-sans font-semibold text-[9px] leading-3 text-[#07845C] whitespace-nowrap">
                VALID FOR ALL EVENTS
              </span>
            </div>

            <p className="font-sans font-normal text-sm leading-5 text-[#52688C]">
              Receive a discount coupon when you register using a valid referral
              code. Valid for 3 months.
            </p>
          </div>

          <div className="flex flex-row items-center justify-center w-fit h-7 gap-x-2 px-4 rounded-full bg-[#EFF4FF]">
            <span className="font-sans font-semibold text-xs leading-4 text-[#061B3A] whitespace-nowrap">
              {isLoading
                ? 'Loading...'
                : `${coupons.length} ${coupons.length === 1 ? 'Coupon' : 'Coupons'}`}
            </span>
          </div>
        </div>

        {isLoading || !isChecked ? (
          <div className="flex flex-col items-center justify-center w-full h-64">
            <p className="font-sans font-normal text-sm text-[#52688C]">
              Loading reward coupons...
            </p>
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center w-full h-64 gap-y-3">
            <p className="font-sans font-normal text-sm text-[#52688C]">
              Unable to load reward coupons.
            </p>

            <button
              type="button"
              onClick={() => refetch()}
              className="font-sans font-semibold text-xs text-[#FF6B1A] cursor-pointer"
            >
              Try Again
            </button>
          </div>
        ) : coupons.length > 0 ? (
          <div className="flex flex-row flex-wrap items-start w-full h-fit gap-4">
            {coupons.map((coupon) => {
              const now = Date.now();

              const isExpired = new Date(coupon.endAt).getTime() <= now;

              const isStarted = new Date(coupon.startAt).getTime() <= now;
              const isUsed = coupon.quota === 0;

              const isAvailable =
                coupon.isActive && isStarted && !isExpired && coupon.quota > 0;

              return (
                <div
                  key={coupon.id}
                  className="flex flex-col w-100 max-w-full h-fit overflow-hidden rounded-xl bg-white border border-[#EFF4FF] shadow-[0px_4px_12px_0px_#061B3A0A]"
                >
                  <div
                    className={`flex flex-row items-center justify-between w-full h-28 px-6 ${
                      isAvailable ? 'bg-[#FF6B1A]' : 'bg-[#A6B2C8]'
                    }`}
                  >
                    <div className="flex flex-col items-start gap-y-1">
                      <span className="font-sans font-bold text-[40px] leading-10 tracking-[-1px] text-white">
                        {Number(coupon.discountPercentage)}%
                      </span>

                      <span className="font-sans font-semibold text-xs leading-4 text-white">
                        DISCOUNT OFF
                      </span>
                    </div>

                    <span
                      className={`px-3 py-1 rounded-full font-sans font-semibold text-[10px] leading-4 ${
                        isUsed
                          ? 'bg-[#F3F4F6] text-[#6B7280]'
                          : isExpired
                            ? 'bg-[#FEE2E2] text-[#DC2626]'
                            : isAvailable
                              ? 'bg-[#DCFCE7] text-[#15803D]'
                              : 'bg-[#EFF4FF] text-[#52688C]'
                      }`}
                    >
                      {isUsed
                        ? 'USED'
                        : isExpired
                          ? 'EXPIRED'
                          : isAvailable
                            ? 'ACTIVE'
                            : 'INACTIVE'}
                    </span>
                  </div>

                  <div className="flex flex-col items-start w-full h-fit gap-y-4 px-6 py-6">
                    <div className="flex flex-col items-start w-full h-fit gap-y-1">
                      <h3 className="font-sans font-bold text-lg leading-6 text-[#061B3A]">
                        Referral Reward
                      </h3>

                      <p className="font-sans font-normal text-xs leading-4 text-[#52688C]">
                        Received by using a referral code during registration
                      </p>
                    </div>

                    <div className="flex flex-row items-center justify-between w-full h-fit gap-x-3 px-4 py-3 rounded-lg bg-[#EFF4FF]">
                      <div className="flex flex-col items-start min-w-0 h-fit gap-y-1">
                        <span className="font-sans font-medium text-[10px] leading-4 text-[#52688C]">
                          COUPON CODE
                        </span>

                        <span
                          className={`font-sans font-bold text-xs leading-5 break-all ${
                            isAvailable ? 'text-[#061B3A]' : 'text-[#A6B2C8]'
                          }`}
                        >
                          {coupon.code}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCopyCoupon(coupon.code)}
                        disabled={!isAvailable}
                        className="flex flex-row items-center justify-center shrink-0 w-fit h-9 gap-x-2 px-4 rounded-full bg-[#061B3A] cursor-pointer disabled:bg-[#D1D5DB] disabled:cursor-not-allowed"
                      >
                        <span className="font-sans font-semibold text-xs leading-4 text-white">
                          Copy
                        </span>
                      </button>
                    </div>

                    <div className="flex flex-row items-start justify-between w-full h-fit gap-x-3 pt-3 border-t border-[#EFF4FF]">
                      <div className="flex flex-col items-start gap-y-1">
                        <span className="font-sans font-normal text-[10px] leading-4 text-[#52688C]">
                          Validity Period
                        </span>

                        <span className="font-sans font-semibold text-xs leading-4 text-[#061B3A]">
                          {formatDate(coupon.startAt)} –{' '}
                          {formatDate(coupon.endAt)}
                        </span>
                      </div>

                      <div className="flex flex-col items-end gap-y-1">
                        <span className="font-sans font-normal text-[10px] leading-4 text-[#52688C]">
                          Remaining
                        </span>

                        <span
                          className={`font-sans font-semibold text-xs leading-4 ${
                            isExpired
                              ? 'text-[#DC2626]'
                              : isAvailable
                                ? 'text-[#FF6B1A]'
                                : 'text-[#A6B2C8]'
                          }`}
                        >
                          {isUsed
                            ? '0 Uses Left'
                            : isExpired
                              ? 'Expired'
                              : isAvailable
                                ? `${coupon.quota} Use Left`
                                : 'Unavailable'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center w-full h-64 gap-y-3">
            <div className="flex flex-row items-center justify-center w-16 h-16 rounded-full bg-[#EFF4FF] border border-[#DEE9FC]">
              <span className="font-sans font-bold text-2xl text-[#52688C]">
                %
              </span>
            </div>

            <h3 className="font-sans font-bold text-xl leading-7 text-[#061B3A]">
              No Reward Coupons Yet
            </h3>

            <p className="font-sans font-normal text-sm leading-5 text-center text-[#52688C]">
              You don&apos;t have any reward coupons yet.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
