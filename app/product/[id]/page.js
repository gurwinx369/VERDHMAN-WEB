import { Suspense } from "react";
import ProductDetailClient from "./ProductDetailClient";

export const dynamic = "force-dynamic";

async function ProductDetailContent({ params }) {
  const resolvedParams = await params;
  const productId = resolvedParams?.id || "";
  return <ProductDetailClient productId={productId} />;
}

export default function ProductDetailPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-7xl p-8 text-center text-muted">
          Loading uniform details...
        </div>
      }
    >
      <ProductDetailContent params={params} />
    </Suspense>
  );
}
