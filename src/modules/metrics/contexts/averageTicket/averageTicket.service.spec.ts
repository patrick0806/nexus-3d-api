import { describe, expect, it, vi } from 'vitest';
import { AverageTicketService } from './averageTicket.service';

describe('AverageTicketService', () => {
  it('delegates the requested period to the repository', async () => {
    const repository = {
      averageTicket: vi.fn().mockResolvedValue({ value: 42 }),
    };

    await expect(
      new AverageTicketService(repository as never).execute({ days: 30 }),
    ).resolves.toEqual({ value: 42 });
    expect(repository.averageTicket).toHaveBeenCalledWith(30);
  });
});
