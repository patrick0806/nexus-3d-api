import { BadGatewayException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { FindCepService } from './find.service';

const address = {
  cep: '01001000',
  state: 'SP',
  city: 'São Paulo',
  neighborhood: 'Centro',
  street: 'Rua Teste',
  service: 'correios',
};

describe('FindCepService', () => {
  it('returns the cached address without calling Brasil API', async () => {
    const repository = {
      findByCep: vi.fn().mockResolvedValue(address),
      create: vi.fn(),
    };
    const service = new FindCepService(repository as never);
    await expect(service.execute('01001-000')).resolves.toEqual(address);
    expect(repository.findByCep).toHaveBeenCalledWith('01001000');
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('fetches, validates and caches a missing address', async () => {
    const repository = {
      findByCep: vi.fn().mockResolvedValue(undefined),
      create: vi.fn().mockResolvedValue(address),
    };
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue({
          ok: true,
          status: 200,
          json: vi.fn().mockResolvedValue(address),
        }),
    );
    await expect(
      new FindCepService(repository as never).execute('01001-000'),
    ).resolves.toEqual(address);
    expect(repository.create).toHaveBeenCalledWith(address);
  });

  it.each([
    [404, NotFoundException],
    [500, BadGatewayException],
  ])('maps Brasil API HTTP status %s', async (status, error) => {
    const repository = { findByCep: vi.fn().mockResolvedValue(undefined) };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status }));
    await expect(
      new FindCepService(repository as never).execute('01001000'),
    ).rejects.toBeInstanceOf(error);
  });

  it('maps network and invalid payload failures to BadGatewayException', async () => {
    const repository = { findByCep: vi.fn().mockResolvedValue(undefined) };
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('timeout')));
    await expect(
      new FindCepService(repository as never).execute('01001000'),
    ).rejects.toBeInstanceOf(BadGatewayException);
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue({
          ok: true,
          status: 200,
          json: vi.fn().mockResolvedValue({ invalid: true }),
        }),
    );
    await expect(
      new FindCepService(repository as never).execute('01001000'),
    ).rejects.toBeInstanceOf(BadGatewayException);
  });
});
