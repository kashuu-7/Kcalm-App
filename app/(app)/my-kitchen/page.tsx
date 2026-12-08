import { Suspense } from "react";
import KitchenHome from "../../components/my-kitchen/KitchenHome";

export default function MyKitchenPage() {
  // useSearchParams (tab) ke liye Suspense zaroori hai
  return (
    <Suspense fallback={null}>
      <KitchenHome />
    </Suspense>
  );
}
