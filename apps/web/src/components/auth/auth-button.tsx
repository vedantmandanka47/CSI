import { Button, type ButtonProps } from '@/components/ui/button';
import { clsx } from 'clsx';

export function AuthButton({ className, ...props }: ButtonProps) {
  return <Button type="submit" size="lg" className={clsx('w-full', className)} {...props} />;
}
