import { Eye, EyeOff } from 'lucide-react';
import { forwardRef, useState, type ComponentProps } from 'react';
import { Input } from '@/components/ui/Field';

/** Champ mot de passe avec bouton afficher / masquer. */
export const PasswordInput = forwardRef<HTMLInputElement, ComponentProps<'input'>>(
  function PasswordInput(props, ref) {
    const [voir, setVoir] = useState(false);
    return (
      <div className="relative">
        <Input ref={ref} {...props} type={voir ? 'text' : 'password'} className="pr-10" />
        <button
          type="button"
          onClick={() => setVoir(!voir)}
          className="text-muted absolute top-1/2 right-3 -translate-y-1/2"
          aria-label={voir ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
        >
          {voir ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    );
  },
);
