import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { authApi } from '@/services/api';
import { messageErreur, probleme } from '@/services/http';
import type { AuthResponse } from '@/types/api';

const SCRIPT = 'https://accounts.google.com/gsi/client';
let chargement: Promise<void> | null = null;

function chargerScript(): Promise<void> {
  if (window.google?.accounts) return Promise.resolve();
  chargement ??= new Promise<void>((ok, ko) => {
    const s = document.createElement('script');
    s.src = SCRIPT;
    s.async = true;
    s.onload = () => ok();
    s.onerror = () => {
      chargement = null;
      ko(new Error('Google indisponible'));
    };
    document.head.appendChild(s);
  });
  return chargement;
}

/**
 * Bouton « Continuer avec Google » : affiché seulement si la connexion Google est configurée sur le serveur
 * (variable GOOGLE_CLIENT_ID). Le jeton reçu de Google est vérifié par le serveur.
 */
export function GoogleButton({
  onSession,
  onRefus,
}: {
  onSession: (r: AuthResponse) => void;
  onRefus?: (message: string) => void;
}) {
  const zone = useRef<HTMLDivElement>(null);
  const [actif, setActif] = useState(false);
  const rappel = useRef({ onSession, onRefus });
  useEffect(() => {
    rappel.current = { onSession, onRefus };
  });

  useEffect(() => {
    let annule = false;
    (async () => {
      try {
        const { clientId } = await authApi.googleConfig();
        if (!clientId || annule) return;
        await chargerScript();
        if (annule || !zone.current || !window.google) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          cancel_on_tap_outside: true,
          callback: async ({ credential }) => {
            try {
              rappel.current.onSession(await authApi.google(credential));
            } catch (e) {
              const p = probleme(e);
              if (p.code === 'COMPTE_DESACTIVE' && rappel.current.onRefus)
                rappel.current.onRefus(p.detail ?? 'Compte désactivé.');
              else toast.error(messageErreur(e, 'Connexion avec Google impossible.'));
            }
          },
        });
        window.google.accounts.id.renderButton(zone.current, {
          theme: 'outline',
          size: 'large',
          text: 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'center',
          width: Math.min(zone.current.clientWidth || 320, 400),
          locale: 'fr',
        });
        setActif(true);
      } catch {
        // Connexion Google indisponible : le formulaire classique reste utilisable.
      }
    })();
    return () => {
      annule = true;
    };
  }, []);

  return (
    <div className={actif ? 'space-y-4' : 'hidden'}>
      <div ref={zone} className="flex min-h-11 w-full justify-center" />
      <div className="text-muted flex items-center gap-3 text-xs">
        <span className="bg-line h-px flex-1" />
        ou avec votre e-mail
        <span className="bg-line h-px flex-1" />
      </div>
    </div>
  );
}
