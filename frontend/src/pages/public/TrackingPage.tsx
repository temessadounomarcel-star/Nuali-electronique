import { PackageSearch, Printer } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { OrderView } from '@/components/order/OrderView';
import { ImpressionRecu } from '@/components/order/Recu';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { EmptyState, ErrorState, Spinner } from '@/components/ui/feedback';
import { useApi } from '@/hooks/useApi';
import { useTitle } from '@/hooks/useTitle';
import { shopApi } from '@/services/api';
import { probleme } from '@/services/http';

function Resultat({ code }: { code: string }) {
  const { data, error, loading, reload } = useApi(() => shopApi.track(code), [code]);
  const [imprimer, setImprimer] = useState(false);
  const finImpression = useCallback(() => setImprimer(false), []);
  if (loading) return <Spinner />;
  if (error) {
    return probleme(error).status === 404 ? (
      <EmptyState titre="Commande introuvable" texte="Vérifiez le code de suivi reçu par e-mail (format NE-XXXXX-XXXXX-XXXXX)." />
    ) : (
      <ErrorState error={error} onRetry={reload} />
    );
  }
  if (!data) return null;
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" icon={<Printer className="size-4" />} onClick={() => setImprimer(true)}>
          Imprimer le reçu
        </Button>
      </div>
      {imprimer && <ImpressionRecu o={data} onDone={finImpression} />}
      <OrderView o={data} />
    </div>
  );
}

export default function TrackingPage() {
  useTitle('Suivi de commande');
  const { code } = useParams();
  const [saisie, setSaisie] = useState(code ?? '');
  const navigate = useNavigate();

  return (
    <div className="container-nu max-w-5xl py-10">
      <div className="mx-auto mb-8 max-w-xl text-center">
        <PackageSearch className="text-primary mx-auto size-12" />
        <h1 className="mt-3 text-3xl font-bold">Suivre une commande</h1>
        <p className="text-muted mt-2 text-sm">Saisissez le code de suivi indiqué dans votre e-mail de confirmation.</p>
        <form
          className="mt-5 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const c = saisie.trim().toUpperCase();
            if (c) navigate(`/suivi/${encodeURIComponent(c)}`);
          }}
        >
          <label htmlFor="code" className="sr-only">
            Code de suivi
          </label>
          <Input id="code" value={saisie} onChange={(e) => setSaisie(e.target.value)} placeholder="NE-XXXXX-XXXXX-XXXXX" className="font-mono uppercase" />
          <Button type="submit">Suivre</Button>
        </form>
      </div>
      {code && <Resultat key={code} code={code} />}
    </div>
  );
}
