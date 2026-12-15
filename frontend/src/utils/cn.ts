import clsx, { type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Concatène des classes et résout les conflits Tailwind (la dernière classe l'emporte). */
export const cn = (...classes: ClassValue[]) => twMerge(clsx(classes));
