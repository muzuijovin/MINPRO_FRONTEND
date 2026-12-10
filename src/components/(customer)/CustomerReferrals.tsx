'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { axiosInstance } from '@/lib/axios-instance.lib';

const POINTS_API_URL = '/api/v1/points/customer';

type PointLot = {
  pointsRemaining: number;
  creditedAt: string;
  expiresAt: string;
  status: 'AVAILABLE' | 'PARTIALLY_USED' | 'FULLY_USED' | 'EXPIRED';
};

type SessionUser = {
  username: string;
  email: string;
  role: string;
  referralCode?: string | null;
  totalPoints?: number;
};

type CustomerPointsData = {
  totalPoints: number;
  pointLots: PointLot[];
};

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

const formatDate = (value: string) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  });
};

export default function CustomerReferralsPage() {
  const [page, setPage] = useState(1);

  const {
    data: user,
    isLoading: isUserLoading,
    isError: isUserError,
  } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async (): Promise<SessionUser> => {
      const response =
        await axiosInstance.get<ApiResponse<SessionUser>>('/api/v1/auth/me');

      return response.data.data;
    },
    retry: false,
  });

  const {
    data: pointsData,
    isLoading: isPointsLoading,
    isError: isPointsError,
    refetch: refetchPoints,
  } = useQuery({
    queryKey: ['customer', 'points'],
    queryFn: async (): Promise<CustomerPointsData> => {
      const response =
        await axiosInstance.get<ApiResponse<CustomerPointsData>>(
          POINTS_API_URL,
        );

      return response.data.data;
    },
    enabled: user?.role === 'CUSTOMER',
    retry: false,
  });

  const referralCode = user?.referralCode ?? '';
  const totalPoints = pointsData?.totalPoints;
  const records = (pointsData?.pointLots ?? []).filter(
    (pointLot) =>
      pointLot.status === 'EXPIRED' ||
      (pointLot.pointsRemaining > 0 &&
        (pointLot.status === 'AVAILABLE' ||
          pointLot.status === 'PARTIALLY_USED')),
  );

  const totalPages = Math.max(1, Math.ceil(records.length / 5));
  const currentPage = Math.min(page, totalPages);

  const displayedPointLots = records.slice(
    (currentPage - 1) * 5,
    currentPage * 5,
  );

  const handleCopyReferralCode = async () => {
    if (!referralCode) return;

    try {
      await navigator.clipboard.writeText(referralCode);
      toast.success('Referral code copied to clipboard.');
    } catch {
      toast.error('Failed to copy referral code.');
    }
  };

  return (
    <div className="flex flex-col items-start w-full min-w-0 h-fit gap-y-8">
      {/* REFERRAL PROGRAM + POINTS OVERVIEW */}
      <div className="flex flex-col lg:flex-row items-stretch w-full h-fit gap-4">
        {/* REFERRAL PROGRAM CARD */}
        <div className="flex flex-col items-start w-full lg:flex-2 min-w-0 h-fit gap-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8 rounded-xl bg-white border border-[#EFF4FF] shadow-[0px_4px_16px_-2px_#061B3A0A]">
          <div className="flex flex-col items-start w-full h-fit gap-y-2">
            <div className="flex flex-row items-center justify-start w-fit h-fit gap-x-1">
              <span className="w-2 h-2 rounded-full bg-[#FF6B1A]" />

              <span className="font-sans font-medium text-[10px] leading-4 tracking-[0.3px] text-[#52688C]">
                REFERRAL PROGRAM
              </span>
            </div>

            <h2 className="font-sans font-bold text-xl leading-7 tracking-[-0.4px] text-[#061B3A]">
              Invite Friends &amp; Earn Points
            </h2>

            <p className="w-full h-fit font-sans font-normal text-sm leading-5 text-[#52688C]">
              Earn 10,000 points for every successful referral. Your friend gets
              a discount coupon when registering with your code.
            </p>
          </div>

          {/* REFERRAL CODE */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between w-full h-fit gap-4 px-4 sm:px-5 py-5 rounded-lg bg-[#EFF4FF]">
            <div className="flex flex-col items-start min-w-0 w-full sm:w-fit h-fit gap-y-1">
              <span className="font-sans font-semibold text-[10px] leading-4 tracking-[0.2px] text-[#52688C]">
                YOUR EXCLUSIVE CODE
              </span>

              <span className="max-w-full break-all font-sans font-bold text-base leading-6 tracking-[0.5px] text-[#061B3A]">
                {isUserLoading
                  ? 'Loading...'
                  : isUserError
                    ? 'Unable to load'
                    : referralCode || 'Not available'}
              </span>
            </div>

            <button
              type="button"
              onClick={handleCopyReferralCode}
              disabled={!referralCode}
              className="flex flex-row items-center justify-center w-full sm:w-fit h-9 gap-x-2 px-4 rounded-full bg-[#FF6B1A] shadow-[0px_2px_4px_0px_#061B3A14] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <img src="/copy.svg" alt="" className="w-3.5 h-3.5 shrink-0" />

              <span className="font-sans font-semibold text-xs leading-4 text-white whitespace-nowrap">
                Copy Referral Code
              </span>
            </button>
          </div>
        </div>

        {/* POINTS OVERVIEW CARD */}
        <div className="flex flex-col items-start w-full lg:flex-1 min-w-0 h-auto gap-y-4 px-4 py-6 sm:px-6 lg:px-8 lg:py-8 rounded-xl bg-white border border-[#EFF4FF] shadow-[0px_4px_16px_-2px_#061B3A0A]">
          <div className="flex flex-row items-center justify-start w-fit h-fit gap-x-1">
            <span className="w-2 h-2 rounded-full bg-[#FF6B1A]" />

            <span className="font-sans font-medium text-[10px] leading-4 tracking-[0.3px] text-[#52688C]">
              POINTS OVERVIEW
            </span>
          </div>

          <div className="flex flex-col items-start w-full h-fit gap-y-1">
            <div className="flex flex-row items-baseline justify-start w-fit h-fit gap-x-1">
              <span className="font-sans font-bold text-[30px] leading-9 tracking-[-0.8px] text-[#061B3A]">
                {isUserLoading || isPointsLoading
                  ? '...'
                  : typeof totalPoints === 'number'
                    ? totalPoints.toLocaleString('en-US')
                    : isPointsError
                      ? '-'
                      : '0'}
              </span>

              <span className="font-sans font-semibold text-xl leading-7 text-[#FF6B1A]">
                pts
              </span>
            </div>

            <p className="font-sans font-normal text-sm leading-5 text-[#52688C]">
              Available points balance.
            </p>
          </div>
        </div>
      </div>

      {/* MY POINT LOTS CARD */}
      <div className="flex flex-col items-start w-full min-w-0 h-fit gap-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8 rounded-xl bg-white border border-[#EFF4FF] shadow-[0px_4px_16px_-2px_#061B3A0A]">
        {/* HEADING */}
        <div className="flex flex-col items-start w-full h-fit gap-y-1">
          <div className="flex flex-row items-center justify-start w-fit h-fit gap-x-2">
            <h2 className="font-sans font-bold text-lg leading-6 tracking-[-0.3px] text-[#061B3A]">
              My Point Lots
            </h2>

            <div className="flex flex-row items-center justify-center w-fit h-5 px-2 rounded-full bg-[#EFF4FF]">
              <span className="font-sans font-semibold text-[10px] leading-4 text-[#061B3A]">
                {pointsData ? `${records.length} Records` : '— Records'}
              </span>
            </div>
          </div>

          <p className="font-sans font-normal text-xs leading-4 text-[#52688C]">
            Each point credit expires 3 months after it is credited.
          </p>
        </div>

        {/* LOADING STATE */}
        {isUserLoading || isPointsLoading ? (
          <div className="flex items-center justify-center w-full h-64">
            <p className="font-sans text-sm text-[#52688C]">
              Loading point lots...
            </p>
          </div>
        ) : isUserError || isPointsError ? (
          /* ERROR STATE */
          <div className="flex flex-col items-center justify-center w-full h-64 gap-y-3">
            <p className="font-sans text-sm text-[#52688C] text-center">
              Point lots data is currently unavailable.
            </p>

            <button
              type="button"
              onClick={() => refetchPoints()}
              className="font-sans font-semibold text-xs text-[#FF6B1A] cursor-pointer"
            >
              Try Again
            </button>
          </div>
        ) : records.length > 0 ? (
          /* POINT LOTS TABLE */
          <div className="flex flex-col items-start w-full min-w-0 h-fit gap-y-5">
            {/* RESPONSIVE TABLE WRAPPER */}
            <div className="w-full min-w-0 overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse table-fixed">
                <thead className="bg-[#EFF4FF]">
                  <tr className="h-11">
                    <th className="w-[25%] px-4 py-3 text-left rounded-l-lg">
                      <span className="font-sans font-semibold text-[10px] leading-4 tracking-[0.3px] text-[#52688C]">
                        POINTS REMAINING
                      </span>
                    </th>

                    <th className="w-[25%] px-4 py-3 text-left">
                      <span className="font-sans font-semibold text-[10px] leading-4 tracking-[0.3px] text-[#52688C]">
                        CREDITED DATE
                      </span>
                    </th>

                    <th className="w-[25%] px-4 py-3 text-left">
                      <span className="font-sans font-semibold text-[10px] leading-4 tracking-[0.3px] text-[#52688C]">
                        EXPIRATION DATE
                      </span>
                    </th>

                    <th className="w-[25%] px-4 py-3 text-left rounded-r-lg">
                      <span className="font-sans font-semibold text-[10px] leading-4 tracking-[0.3px] text-[#52688C]">
                        STATUS
                      </span>
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {displayedPointLots.map((pointLot, index) => (
                    <tr
                      key={`${pointLot.creditedAt}-${index}`}
                      className="h-14 border-b border-[#EFF4FF]"
                    >
                      {/* POINTS REMAINING */}
                      <td className="px-4 py-3">
                        <span
                          className={`font-sans font-semibold text-sm leading-5 ${
                            pointLot.status === 'EXPIRED'
                              ? 'text-[#A6B2C8]'
                              : 'text-[#061B3A]'
                          }`}
                        >
                          {pointLot.pointsRemaining.toLocaleString('en-US')} pts
                        </span>
                      </td>

                      {/* CREDITED DATE */}
                      <td className="px-4 py-3">
                        <span className="font-sans font-normal text-sm leading-5 text-[#52688C]">
                          {formatDate(pointLot.creditedAt)}
                        </span>
                      </td>

                      {/* EXPIRATION DATE */}
                      <td className="px-4 py-3">
                        <span className="font-sans font-normal text-sm leading-5 text-[#52688C]">
                          {formatDate(pointLot.expiresAt)}
                        </span>
                      </td>

                      {/* STATUS */}
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center justify-center w-fit px-3 py-1 rounded-full font-sans font-semibold text-[10px] leading-4 whitespace-nowrap ${
                            pointLot.status === 'EXPIRED'
                              ? 'bg-[#FEE2E2] text-[#DC2626]'
                              : pointLot.status === 'PARTIALLY_USED'
                                ? 'bg-[#FEF3C7] text-[#D97706]'
                                : 'bg-[#DCFCE7] text-[#15803D]'
                          }`}
                        >
                          {pointLot.status.replace(/_/g, ' ')}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* PAGINATION */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between w-full h-fit gap-3 sm:gap-0 pt-1">
              <span className="font-sans font-normal text-xs leading-4 text-[#52688C]">
                Showing {(currentPage - 1) * 5 + 1}-
                {Math.min(currentPage * 5, records.length)} of {records.length}{' '}
                point lots
              </span>

              <div className="flex flex-row items-center justify-end w-fit h-fit gap-x-2">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setPage(currentPage - 1)}
                  className="flex flex-row items-center justify-center w-fit h-8 gap-x-1 px-3 rounded-lg bg-white border border-[#EFF4FF] text-[#061B3A] disabled:text-[#A6B2C8] disabled:cursor-not-allowed cursor-pointer"
                >
                  <span className="font-sans font-medium text-xs leading-4">
                    Previous
                  </span>
                </button>

                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setPage(currentPage + 1)}
                  className="flex flex-row items-center justify-center w-fit h-8 gap-x-1 px-3 rounded-lg bg-white border border-[#EFF4FF] text-[#061B3A] disabled:text-[#A6B2C8] disabled:cursor-not-allowed cursor-pointer"
                >
                  <span className="font-sans font-medium text-xs leading-4">
                    Next
                  </span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* EMPTY STATE */
          <div className="flex flex-col items-center justify-center w-full h-64 gap-y-3">
            <div className="flex flex-row items-center justify-center w-16 h-16 rounded-full bg-[#EFF4FF]">
              <img src="/coins.svg" alt="Coins" className="w-7 h-7 shrink-0" />
            </div>

            <h3 className="font-sans font-bold text-lg leading-6 text-[#061B3A] text-center">
              No Point Lots Yet
            </h3>

            <p className="max-w-md font-sans font-normal text-sm leading-5 text-center text-[#52688C]">
              You haven&apos;t earned any referral points yet. Invite friends
              using your referral code to start earning points.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
