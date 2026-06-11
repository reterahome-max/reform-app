import { Suspense } from "react";
import NewEstimateContent from "./NewEstimateContent";

export default function NewEstimatePage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      }
    >
      <NewEstimateContent />
    </Suspense>
  );
}
