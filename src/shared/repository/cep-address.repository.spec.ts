import { describe, expect, it, vi } from 'vitest';
import { CepAddressRepository } from './cep-address.repository';

function select<T>(result: T) {
  const q = { from: vi.fn(), where: vi.fn().mockResolvedValue(result) };
  q.from.mockReturnValue(q);
  return q;
}
describe('CepAddressRepository', () => {
  it('finds an address by CEP', async () => {
    const address = { cep: '01001000', city: 'São Paulo' };
    const db = { select: vi.fn().mockReturnValue(select([address])) };
    await expect(
      new CepAddressRepository(db as never).findByCep('01001000'),
    ).resolves.toBe(address);
  });

  it('returns the inserted address or the existing row on conflict', async () => {
    const address = { cep: '01001000', city: 'São Paulo' };
    const returning = vi.fn().mockResolvedValueOnce([]);
    const insert = { values: vi.fn(), onConflictDoNothing: vi.fn(), returning };
    insert.values.mockReturnValue(insert);
    insert.onConflictDoNothing.mockReturnValue(insert);
    const db = {
      insert: vi.fn().mockReturnValue(insert),
      select: vi.fn().mockReturnValue(select([address])),
    };
    await expect(
      new CepAddressRepository(db as never).create(address as never),
    ).resolves.toBe(address);
    expect(insert.onConflictDoNothing).toHaveBeenCalled();
  });
});
