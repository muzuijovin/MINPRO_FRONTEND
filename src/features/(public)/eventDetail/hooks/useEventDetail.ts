import { useQuery } from "@tanstack/react-query";
import { AxiosError } from "axios";
import { axiosInstance } from "@/lib/axios-instance.lib";
import { ApiResponse } from "@/types/api-response.type";
import { EventDetail } from "@/types/event.type";

// GET /api/v1/events/:slug
export function useEventDetail(slug: string) {
  return useQuery({
    queryKey: ["events", "detail", slug],
    queryFn: async () => {
      const res = await axiosInstance.get<ApiResponse<EventDetail>>(
        `/api/v1/events/${slug}`,
      );

      return res?.data?.data;
    },

    // Slug kosong, jangan request dahulu
    enabled: !!slug,

    // Error 404 tidak perlu dicoba ulang
    retry: (failureCount, error) =>
      !isNotFoundError(error) && failureCount < 2,
  });
}

export const isNotFoundError = (error: unknown) =>
  error instanceof AxiosError && error.response?.status === 404;