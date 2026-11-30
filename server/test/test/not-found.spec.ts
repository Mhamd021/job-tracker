import { NotFoundException } from '@nestjs/common';
import { orNotFound } from '../../src/common/not-found';

describe('orNotFound', () => {
  it('converts a P2025 error to NotFoundException', async () => {
    await expect(orNotFound(Promise.reject(Object.assign(new Error('missing'), { code: 'P2025' }))))
      .rejects.toThrow(new NotFoundException('Application not found'));
  });

  it('rethrows a different error object unchanged', async () => {
    const failure = Object.assign(new Error('boom'), { code: 'P2002' });

    await expect(orNotFound(Promise.reject(failure))).rejects.toBe(failure);
  });

  it('returns a successful operation value', async () => {
    await expect(orNotFound(Promise.resolve('updated'))).resolves.toBe('updated');
  });
});
