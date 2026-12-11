import { Suspense } from 'react';
import { CreateVoucherSection } from '@/features/organizer/voucher/createVoucher/createVoucher';

export default function CreateVoucherPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <span className="loading loading-spinner loading-md text-primary" />
        </div>
      }
    >
      <CreateVoucherSection />
    </Suspense>
  );
}