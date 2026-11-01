import { describe, expect, it, vi } from 'vitest';
import { FindByIdService } from './findById.service';

it('returns a user without the password', async () => {
  const user = { id: 'user-1', email: 'user@example.com', password: 'secret' };
  const repository = { findById: vi.fn().mockResolvedValue(user) };
  const result = await new FindByIdService(repository as never).execute(
    'user-1',
  );
  expect(result).toEqual({ id: 'user-1', email: 'user@example.com' });
  expect(repository.findById).toHaveBeenCalledWith('user-1');
});
