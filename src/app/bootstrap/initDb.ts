import { getDatabase } from '@/services/db/client';

export interface BootstrapResult {
  ok: boolean;
  message: string;
}

export async function initializeDatabase(): Promise<BootstrapResult> {
  try {
    await getDatabase();
    return { ok: true, message: 'Banco local pronto.' };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : 'Falha desconhecida ao abrir o banco local.',
    };
  }
}
