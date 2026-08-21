import { useEffect, useRef } from 'react';

import { useLocation } from '@/shared/hooks/useLocation';

import { runLostAlert } from '../services/lostAlert';

/**
 * Dispara o alerta comunitário de perdidos uma vez por sessão quando habilitado
 * (usuário autenticado). Best-effort: falha de permissão/localização nunca quebra o app.
 */
export function useLostAlert(enabled: boolean): void {
  const { capture } = useLocation();
  const ran = useRef(false);

  useEffect(() => {
    if (!enabled || ran.current) return;
    ran.current = true;
    void (async () => {
      try {
        const location = await capture();
        if (location) await runLostAlert(location);
      } catch {
        // silencioso: o alerta é complementar, não pode interromper a experiência.
      }
    })();
  }, [enabled, capture]);
}
