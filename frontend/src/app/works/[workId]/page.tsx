import { Suspense } from "react";
import { WorkDetails } from "@/features/catalog/components/work-details/WorkDetails";

interface WorkPageProps {
  params: Promise<{ workId: string }>;
}

export default function WorkPage({ params }: WorkPageProps) {
  return (
    <Suspense
      fallback={
        <main>
          <p role="status" aria-live="polite">
            Carregando detalhes da obra…
          </p>
        </main>
      }
    >
      <WorkPageContent params={params} />
    </Suspense>
  );
}

async function WorkPageContent({ params }: WorkPageProps) {
  const { workId } = await params;
  return <WorkDetails key={workId} workId={workId} />;
}
