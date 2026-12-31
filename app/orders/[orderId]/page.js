import { Suspense } from "react";
import OrderDetailClient from "./OrderDetailClient";

export const dynamic = "force-dynamic";

async function OrderDetailContent({ params }) {
  const resolvedParams = await params;
  const orderId = resolvedParams?.orderId || "";
  return <OrderDetailClient orderId={orderId} />;
}

export default function OrderDetailPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-[1000px] px-4 md:px-6 py-10 text-sm text-muted">
          Loading order details...
        </div>
      }
    >
      <OrderDetailContent params={params} />
    </Suspense>
  );
}
