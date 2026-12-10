import type { ReactNode } from 'react';
import CustomerProfileLayout from '@/components/(customer)/CustomerProfileLayout';


export const instant = false;

export default function ProfileLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <CustomerProfileLayout>
      {children}
    </CustomerProfileLayout>
  );
}