import { Suspense } from "react";
import SchoolUniformClient from "./SchoolUniformClient";

export const dynamic = "force-dynamic";

async function SchoolUniformContent({ params }) {
  const resolvedParams = await params;
  const slug = resolvedParams?.slug || "";
  return <SchoolUniformClient slug={slug} />;
}

export default function SchoolUniformPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-7xl p-8 text-center text-muted">
          Loading school catalog...
        </div>
      }
    >
      <SchoolUniformContent params={params} />
    </Suspense>
  );
}
