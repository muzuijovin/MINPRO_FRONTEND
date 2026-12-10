'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { axiosInstance } from '@/lib/axios-instance.lib';
import {
  ChevronLeft,
  ChevronRight,
  Search,
  Ticket,
  CalendarDays,
  Pencil,
} from 'lucide-react';

// =====================================================
// TYPES
// =====================================================

type OrganizerEvent = {
  id?: string;
  slug: string;
  title: string;
  startsAt: string | null;
  typePrice: 'FREE' | 'PAID';
  price: string | number;
  quota: number;
  ticketsSold?: number;
  categories?: {
    name: string;
  };
};

type EventsResponse = {
  events: OrganizerEvent[];
  totalEvents: number;
};

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
};

const PAGE_SIZE = 4;

// =====================================================
// API
// =====================================================

async function getOrganizerEvents() {
  const response = await axiosInstance.get<ApiResponse<EventsResponse>>(
    '/api/v1/organizer-dashboard/events',
  );

  return response.data.data;
}

// =====================================================
// HELPERS
// =====================================================

function formatRupiah(amount: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatEventDate(value: string | null) {
  if (!value) return { date: 'Date not set', time: '-' };

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return { date: '-', time: '-' };
  }

  const options = { timeZone: 'Asia/Jakarta' };

  return {
    date: new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      ...options,
    }).format(date),
    time: new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      ...options,
    }).format(date),
  };
}

// =====================================================
// EMPTY STATE
// =====================================================

function EventsEmptyState({ isEmpty }: { isEmpty: boolean }) {
  return (
    <div className="flex min-h-[279.5px] flex-col items-center justify-center bg-white text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EFF4FF]">
        <CalendarDays size={28} className="text-[#0066FF]" />
      </div>

      <h2 className="text-[18px] font-bold text-[#061B3A]">
        {isEmpty ? 'No Events Yet' : 'No Events Found'}
      </h2>

      <p className="mt-2 max-w-[384px] text-[14px] leading-[23px] text-[#4D5E81]">
        {isEmpty
          ? "You haven't created any events yet. Create your first event to get started."
          : 'No events match your search.'}
      </p>
    </div>
  );
}

// =====================================================
// MAIN PAGE
// =====================================================

export default function MyEventsPage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const { data, isLoading, isError, isFetching, refetch } = useQuery({
    queryKey: ['organizer-dashboard-events'],
    queryFn: getOrganizerEvents,
  });

  const events = useMemo(() => data?.events ?? [], [data?.events]);

  const filteredEvents = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return events.filter((event) =>
      event.title.toLowerCase().includes(keyword),
    );
  }, [events, search]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / PAGE_SIZE));

  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;

  const visibleEvents = filteredEvents.slice(
    startIndex,
    startIndex + PAGE_SIZE,
  );

  const firstItem = filteredEvents.length === 0 ? 0 : startIndex + 1;

  const lastItem = Math.min(startIndex + PAGE_SIZE, filteredEvents.length);

  function handleSearch(value: string) {
    setSearch(value);
    setCurrentPage(1);
  }

  function handleEdit(event: OrganizerEvent) {
    router.push(`/organizer-preview/events/${event.id}/edit`);
  }

  return (
    <main className="w-full min-w-0 bg-[#F6F8FF] p-6 lg:p-8">
      <section className="w-full overflow-hidden rounded-[12px] border border-[#E9EFFB] bg-white shadow-[0_2px_8px_rgba(6,27,58,0.03)]">
        {/* HEADER */}

        <div className="border-b border-[#E9EFFB] px-6 pt-6 pb-5">
          <h1 className="text-[18px] leading-[26px] font-bold text-[#061B3A]">
            Event Management
          </h1>

          <p className="mt-1 text-[12px] leading-[18px] text-[#8290AB]">
            View, search, and manage your events.
          </p>

          <div className="relative mt-5 w-full sm:w-[300px]">
            <Search
              size={16}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#9BA9C4]"
            />

            <input
              type="text"
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search event name..."
              className="h-[38px] w-full rounded-[9px] border border-[#E9EFFB] bg-[#F6F8FF] pr-3 pl-9 text-[12px] text-[#061B3A] outline-none placeholder:text-[#9BA9C4] focus:border-[#FE650E]"
            />
          </div>
        </div>

        {/* CONTENT */}

        {isLoading ? (
          <div className="flex min-h-[279px] items-center justify-center text-[13px] text-[#8290AB]">
            Loading events...
          </div>
        ) : isError ? (
          <div className="flex min-h-[279px] flex-col items-center justify-center gap-3">
            <p className="text-[13px] text-red-600">
              Failed to load events from backend.
            </p>

            <button
              type="button"
              onClick={() => refetch()}
              className="rounded-lg bg-[#FE650E] px-4 py-2 text-[12px] font-semibold text-white"
            >
              Try Again
            </button>
          </div>
        ) : visibleEvents.length > 0 ? (
          <>
            {/* TABLE */}

            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[850px] table-fixed border-collapse text-left">
                <colgroup>
                  <col className="w-[33%]" />
                  <col className="w-[19%]" />
                  <col className="w-[16%]" />
                  <col className="w-[20%]" />
                  <col className="w-[12%]" />
                </colgroup>

                <thead className="bg-[#FAFBFE]">
                  <tr className="border-b border-[#E9EFFB] text-[10px] font-semibold text-[#9BA9C4]">
                    <th className="px-6 py-3">EVENT</th>
                    <th className="px-3 py-3">DATE & TIME</th>
                    <th className="px-3 py-3">TICKET PRICE</th>
                    <th className="px-3 py-3">TICKETS SOLD</th>
                    <th className="px-3 py-3 text-center">ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {visibleEvents.map((event) => {
                    const eventDate = formatEventDate(event.startsAt);

                    const sold = event.ticketsSold;
                    const hasSoldData =
                      typeof sold === 'number' && Number.isFinite(sold);

                    const percentage =
                      hasSoldData && event.quota > 0
                        ? Math.round((sold / event.quota) * 100)
                        : 0;

                    return (
                      <tr
                        key={event.id ?? event.slug}
                        className="border-b border-[#E9EFFB] last:border-0"
                      >
                        {/* EVENT */}

                        <td className="px-6 py-4">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#12385A] to-[#16B3D5]">
                              <Ticket size={17} className="text-white" />
                            </div>

                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[12px] font-bold text-[#061B3A]">
                                {event.title}
                              </p>

                              <p className="mt-1 truncate text-[10px] text-[#9BA9C4]">
                                {event.categories?.name ?? '-'}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* DATE */}

                        <td className="px-3 py-4">
                          <p className="text-[11px] font-medium text-[#66799C]">
                            {eventDate.date}
                          </p>

                          <p className="mt-1 text-[10px] text-[#9BA9C4]">
                            {eventDate.time === '-'
                              ? '-'
                              : `${eventDate.time} WIB`}
                          </p>
                        </td>

                        {/* PRICE */}

                        <td className="px-3 py-4">
                          <span className="text-[12px] font-bold text-[#061B3A]">
                            {event.typePrice === 'FREE'
                              ? 'Free'
                              : formatRupiah(Number(event.price))}
                          </span>
                        </td>

                        {/* TICKETS SOLD */}

                        <td className="px-3 py-4">
                          {hasSoldData ? (
                            <div>
                              <p className="text-[11px] font-semibold text-[#061B3A]">
                                {sold.toLocaleString('id-ID')}
                                {' / '}
                                {event.quota.toLocaleString('id-ID')}{' '}
                                <span className="text-[#18A875]">
                                  ({percentage}%)
                                </span>
                              </p>

                              <div className="mt-[6px] h-[5px] w-[105px] overflow-hidden rounded-full bg-[#E9EFFB]">
                                <div
                                  className="h-full rounded-full bg-[#18A875]"
                                  style={{
                                    width: `${Math.min(
                                      Math.max(percentage, 0),
                                      100,
                                    )}%`,
                                  }}
                                />
                              </div>
                            </div>
                          ) : (
                            <span className="text-[11px] text-[#9BA9C4]">
                              Not available
                            </span>
                          )}
                        </td>

                        {/* ACTIONS */}

                        <td className="px-3 py-4 text-center">
                          <button
                            type="button"
                            onClick={() => handleEdit(event)}
                            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#FFDCC8] bg-[#FFF3EA] px-3 py-2 text-[11px] font-semibold text-[#FE650E] hover:bg-[#FFE8D8]"
                          >
                            <Pencil size={13} />
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* PAGINATION */}

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E9EFFB] px-6 py-3">
              <p className="text-[12px] text-[#66799C]">
                Showing {firstItem}–{lastItem} of {filteredEvents.length} events
                {isFetching ? ' · Updating...' : ''}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() =>
                    setCurrentPage((page) => Math.max(1, page - 1))
                  }
                  className="flex h-[30px] items-center gap-1 rounded-[8px] border border-[#E9EFFB] bg-[#F6F8FF] px-3 text-[12px] text-[#66799C] disabled:opacity-50"
                >
                  <ChevronLeft size={14} />
                  Previous
                </button>

                <span className="rounded-[8px] bg-[#FFF4EE] px-3 py-1 text-[12px] font-bold text-[#FF6B1A]">
                  {safePage}
                </span>

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((page) => Math.min(totalPages, page + 1))
                  }
                  className="flex h-[30px] items-center gap-1 rounded-[8px] border border-[#E9EFFB] bg-[#F6F8FF] px-3 text-[12px] text-[#66799C] disabled:opacity-50"
                >
                  Next
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </>
        ) : (
          <EventsEmptyState isEmpty={events.length === 0} />
        )}
      </section>
    </main>
  );
}
