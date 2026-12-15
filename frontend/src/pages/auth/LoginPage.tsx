import { Link, Navigate } from 'react-router';
import { AuthCard } from '@/components/auth/AuthCard';
import { LoginForm } from '@/components/auth/LoginForm';
import { useTitle } from '@/hooks/useTitle';
import { useAuth } from '@/store/auth';

export default function LoginPage() {
  useTitle('Connexion');
  const user = useAuth((s) => s.user);
  if (user) return <Navigate to={user.staff ? '/admin' : '/compte'} replace />;
  return (
    <AuthCard
      titre="Connexion"
      sousTitre="Un seul accès pour tous : clients, équipe et livreurs."
      pied={
        <>
          Pas encore de compte ?{' '}
          <Link to="/inscription" className="text-primary-ink font-medium hover:underline">
            Créer un compte
          </Link>
        </>
      }
    >
      <LoginForm />
    </AuthCard>
  );
}
