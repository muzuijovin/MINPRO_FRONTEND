
"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import { axiosInstance } from "@/lib/axios-instance.lib";

type BackendAttendee = {
  transactionCode: string;
  quantity: number;
  finalAmount: number | string;
  createdAt: string;
  users: {
    username: string;
    email: string;
    customerProfile?: {
      fullname?: string | null;
    } | null;
  };
  events: {
    title: string;
    slug: string;
  };
  tickets: {
    status: string;
    issuedAt: string;
  }[];
};

type Attendee = {
  id: string;
  name: string;
  email: string;
  event: string;
  transactionCode: string;
  ticketQuantity: number;
  totalPaid: number;
  paymentStatus: "PAID";
};

type AttendeesResponse = {
  success: boolean;
  message: string;
  data: {
    attendees: BackendAttendee[];
    totalTransactions: number;
    totalTickets: number;
    totalAttendees: number;
  };
};

const ITEMS_PER_PAGE = 4;

const formatCurrency = (value: number) => {
  return `Rp ${value.toLocaleString("id-ID")}`;
};

async function fetchOrganizerAttendees(): Promise<Attendee[]> {
  const response = await axiosInstance.get<AttendeesResponse>(
    "/api/v1/organizer-dashboard/attendees"
  );

  return response.data.data.attendees.map((item) => ({
    id: item.transactionCode,
    name:
      item.users.customerProfile?.fullname ||
      item.users.username,
    email: item.users.email,
    event: item.events.title,
    transactionCode: item.transactionCode,
    ticketQuantity: item.quantity,
    totalPaid: Number(item.finalAmount),
    paymentStatus: "PAID" as const,
  }));
}

export default function AttendeesPage() {
  const [search, setSearch] = useState("");
  const [selectedEvent, setSelectedEvent] = useState("All Events");
  const [currentPage, setCurrentPage] = useState(1);

  const {
    data: attendees = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["organizer-dashboard-attendees"],
    queryFn: fetchOrganizerAttendees,
    retry: false,
  });

  const eventOptions = useMemo(() => {
    return [
      "All Events",
      ...Array.from(
        new Set(attendees.map((attendee) => attendee.event))
      ),
    ];
  }, [attendees]);

  const filteredAttendees = useMemo(() => {
    return attendees.filter((attendee) => {
      const keyword = search.toLowerCase().trim();

      const matchesSearch =
        attendee.name.toLowerCase().includes(keyword) ||
        attendee.email.toLowerCase().includes(keyword);

      const matchesEvent =
        selectedEvent === "All Events" ||
        attendee.event === selectedEvent;

      return matchesSearch && matchesEvent;
    });
  }, [attendees, search, selectedEvent]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAttendees.length / ITEMS_PER_PAGE)
  );

  const safeCurrentPage = Math.min(currentPage, totalPages);

  const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;

  const paginatedAttendees = filteredAttendees.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE
  );

  const showingFrom =
    filteredAttendees.length === 0 ? 0 : startIndex + 1;

  const showingTo = Math.min(
    startIndex + ITEMS_PER_PAGE,
    filteredAttendees.length
  );

  const isPreviousDisabled = safeCurrentPage === 1;
  const isNextDisabled = safeCurrentPage === totalPages;

  return (
    <main className="min-h-full w-full bg-[#F6F8FF] px-[32px] py-[32px] font-['Plus_Jakarta_Sans',sans-serif]">
      <section className="w-full rounded-[16px] bg-white p-[24px] shadow-[0_2px_8px_0_rgba(6,27,58,0.03)]">

        {/* FEATURE 2 - NOMOR 3: Organizer Attendees */}

        <header className="flex w-full flex-col gap-[4px]">
          <h1 className="text-[20px] leading-[28px] font-bold text-[#061B3A]">
            Attendee List
          </h1>

          <p className="text-[14px] leading-[20px] font-normal text-[#9BA9C4]">
            View customers with confirmed ticket purchases.
          </p>
        </header>

        <div className="mt-[24px] flex flex-wrap items-center gap-[16px]">
          <div className="relative flex h-[40px] w-full max-w-[340px] items-center rounded-[12px] bg-[#F6F8FF]">
            <Search
              size={16}
              strokeWidth={2}
              className="pointer-events-none absolute left-[16px] text-[#9BA9C4]"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search attendee name or email..."
              aria-label="Search attendee name or email"
              className="h-full w-full rounded-[12px] bg-transparent pr-[16px] pl-[44px] text-[12px] leading-[16px] font-normal text-[#061B3A] outline-none placeholder:text-[#9BA9C4] focus:ring-2 focus:ring-[#FF6B1A]/20"
            />
          </div>

          <div className="relative h-[40px] w-[210px] max-w-full">
            <select
              value={selectedEvent}
              onChange={(event) => {
                setSelectedEvent(event.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter attendees by event"
              className="h-full w-full appearance-none rounded-[12px] bg-white px-[12px] pr-[36px] text-[12px] leading-[16px] font-semibold text-[#4D5E81] outline-none focus:ring-2 focus:ring-[#FF6B1A]/20"
            >
              {eventOptions.map((eventName) => (
                <option key={eventName} value={eventName}>
                  {eventName}
                </option>
              ))}
            </select>

            <ChevronDown
              size={16}
              strokeWidth={2}
              className="pointer-events-none absolute top-1/2 right-[12px] -translate-y-1/2 text-[#9BA9C4]"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="mt-[24px] flex h-[294px] items-center justify-center rounded-[16px] border border-[#E9EFFB]">
            <p className="text-[14px] text-[#9BA9C4]">
              Loading attendees...
            </p>
          </div>
        ) : isError ? (
          <div className="mt-[24px] flex h-[294px] flex-col items-center justify-center gap-4 rounded-[16px] border border-[#E9EFFB]">
            <p className="text-[14px] font-semibold text-[#061B3A]">
              Failed to load attendees.
            </p>

            <button
              type="button"
              onClick={() => void refetch()}
              className="rounded-[8px] bg-[#FF6B1A] px-4 py-2 text-[12px] font-semibold text-white"
            >
              Retry
            </button>
          </div>
        ) : attendees.length === 0 ? (
          <div className="mt-[24px] flex h-[294px] w-full flex-col items-center rounded-[16px] border border-[#E9EFFB] bg-white pt-[72px] pb-[64px]">
            <div className="flex h-[80px] w-full shrink-0 justify-center pb-[16px]">
              <div className="flex h-[64px] w-[64px] items-center justify-center rounded-[16px] bg-[#EFF4FF]">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="32"
                  height="32"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#3B82F6"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
            </div>

            <div className="flex h-[36px] w-full shrink-0 items-start justify-center pb-[8px]">
              <h3 className="text-center text-[18px] leading-[28px] font-bold text-[#061B3A]">
                No Attendees Yet
              </h3>
            </div>

            <div className="flex h-[40px] w-full shrink-0 items-center justify-center px-4">
              <p className="max-w-[426.36px] text-center text-[14px] leading-[20px] font-normal text-[#9BA9C4]">
                Attendees will appear here once customers complete their ticket
                payments.
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-[24px] w-full overflow-x-auto">
              <table className="w-full min-w-[850px] border-collapse text-left">
                <thead>
                  <tr className="h-[40px] bg-[#F6F8FF]">
                    {[
                      "ATTENDEE",
                      "EVENT",
                      "TRANSACTION CODE",
                      "TICKET QTY",
                      "TOTAL PAID",
                      "PAYMENT STATUS",
                    ].map((heading) => (
                      <th
                        key={heading}
                        scope="col"
                        className="px-[16px] py-[12px] text-[11px] leading-[16px] font-semibold tracking-[0.2px] whitespace-nowrap text-[#9BA9C4]"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {paginatedAttendees.map((attendee) => (
                    <tr
                      key={attendee.id}
                      className="h-[64px] border-b border-[#F1F5F9] last:border-b-0"
                    >
                      <td className="px-[16px] py-[12px]">
                        <div className="flex flex-col gap-[2px]">
                          <span className="text-[13px] leading-[18px] font-bold whitespace-nowrap text-[#061B3A]">
                            {attendee.name}
                          </span>
                          <span className="text-[11px] leading-[16px] font-normal whitespace-nowrap text-[#9BA9C4]">
                            {attendee.email}
                          </span>
                        </div>
                      </td>

                      <td className="px-[16px] py-[12px]">
                        <span className="text-[12px] leading-[18px] font-bold whitespace-nowrap text-[#061B3A]">
                          {attendee.event}
                        </span>
                      </td>

                      <td className="px-[16px] py-[12px]">
                        <span className="inline-flex rounded-[4px] bg-[#F6F8FF] px-[6px] py-[4px] text-[10px] leading-[14px] font-semibold whitespace-nowrap text-[#4D5E81]">
                          {attendee.transactionCode}
                        </span>
                      </td>

                      <td className="px-[16px] py-[12px]">
                        <span className="text-[12px] leading-[18px] font-normal whitespace-nowrap text-[#4D5E81]">
                          {attendee.ticketQuantity}{" "}
                          {attendee.ticketQuantity === 1
                            ? "ticket"
                            : "tickets"}
                        </span>
                      </td>

                      <td className="px-[16px] py-[12px]">
                        <span className="text-[12px] leading-[18px] font-bold whitespace-nowrap text-[#061B3A]">
                          {formatCurrency(attendee.totalPaid)}
                        </span>
                      </td>

                      <td className="px-[16px] py-[12px]">
                        <span className="inline-flex items-center justify-center rounded-full bg-[#DCFCE7] px-[10px] py-[5px] text-[10px] leading-[14px] font-bold text-[#16A34A]">
                          {attendee.paymentStatus}
                        </span>
                      </td>
                    </tr>
                  ))}

                  {paginatedAttendees.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-[16px] py-[48px] text-center"
                      >
                        <p className="text-[14px] font-semibold text-[#061B3A]">
                          No attendees found
                        </p>
                        <p className="mt-[4px] text-[12px] text-[#9BA9C4]">
                          No attendees match your search or selected event.
                        </p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <footer className="mt-[24px] flex w-full flex-wrap items-center justify-between gap-[16px]">
              <div className="flex min-h-[16px] items-center">
                <p className="text-[12px] leading-[16px] font-normal text-[#4D5E81]">
                  Showing {showingFrom}–{showingTo} of{" "}
                  {filteredAttendees.length} attendees
                </p>
              </div>

              <div className="flex h-[28px] items-center gap-[6px]">
                <button
                  type="button"
                  disabled={isPreviousDisabled}
                  onClick={() =>
                    setCurrentPage((page) => Math.max(1, page - 1))
                  }
                  className="flex h-[28px] items-center justify-center gap-[4px] rounded-[8px] bg-[#F6F8FF] px-[12px] py-[6px] text-[12px] leading-[16px] font-semibold text-[#9BA9C4] transition-colors hover:enabled:bg-[#E9EFFB] disabled:cursor-not-allowed"
                >
                  <ChevronLeft size={12} strokeWidth={2} />
                  <span>Previous</span>
                </button>

                <button
                  type="button"
                  aria-label={`Page ${safeCurrentPage}`}
                  aria-current="page"
                  className="flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-[8px] bg-[#FF6B1A] text-[12px] leading-[16px] font-bold text-white"
                >
                  {safeCurrentPage}
                </button>

                <button
                  type="button"
                  disabled={isNextDisabled}
                  onClick={() =>
                    setCurrentPage((page) =>
                      Math.min(totalPages, page + 1)
                    )
                  }
                  className="flex h-[28px] items-center justify-center gap-[4px] rounded-[8px] bg-[#F6F8FF] px-[12px] py-[6px] text-[12px] leading-[16px] font-semibold text-[#9BA9C4] transition-colors hover:enabled:bg-[#E9EFFB] disabled:cursor-not-allowed"
                >
                  <span>Next</span>
                  <ChevronRight size={12} strokeWidth={2} />
                </button>
              </div>
            </footer>
          </>
        )}
      </section>
    </main>
  );
}
