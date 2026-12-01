import { api } from 'src/boot/axios';
import type { RatingSummary } from 'src/shared/types/rating';

/** HTTP-клиент оценок комикса. */
export class RatingsService {
  async get(comicId: number | string): Promise<RatingSummary> {
    const { data } = await api.get<RatingSummary>(
      `/comics/${comicId}/rating`,
    );
    return data;
  }

  async set(comicId: number | string, rate: number): Promise<RatingSummary> {
    const { data } = await api.put<RatingSummary>(
      `/comics/${comicId}/rating`,
      { rate },
    );
    return data;
  }

  async remove(comicId: number | string): Promise<RatingSummary> {
    const { data } = await api.delete<RatingSummary>(
      `/comics/${comicId}/rating`,
    );
    return data;
  }
}

export const ratingsService = new RatingsService();
