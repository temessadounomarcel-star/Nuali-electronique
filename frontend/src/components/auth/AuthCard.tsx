import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Logo } from '@/components/layout/Logo';

export function AuthCard({
  titre,
  sousTitre,
  children,
  pied,
}: {
  titre: string;
  sousTitre?: string;
  children: ReactNode;
  pied?: ReactNode;
}) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="card shadow-card w-full max-w-md p-8"
      >
        <Link to="/" className="mb-6 flex justify-center" aria-label="NUALI ELECTRONIQUE, accueil">
          <Logo />
        </Link>
        <h1 className="text-center text-2xl font-bold">{titre}</h1>
        {sousTitre && <p className="text-muted mt-2 text-center text-sm">{sousTitre}</p>}
        <div className="mt-8">{children}</div>
        {pied && <div className="text-muted mt-6 text-center text-sm">{pied}</div>}
      </motion.div>
    </div>
  );
}
