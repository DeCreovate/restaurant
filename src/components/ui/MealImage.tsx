import { UtensilsCrossed } from "lucide-react";

/** A meal photo, or a clearly empty plate until one is uploaded. */
export function MealImage({ imageId, name, className = "" }: { imageId: string | null; name: string; className?: string }) {
  if (!imageId) {
    return (
      <div role="img" aria-label={`No photo of ${name} yet`} className={`grid place-items-center bg-mist text-leaf/40 ${className}`}>
        <UtensilsCrossed aria-hidden className="size-1/4 max-h-12" />
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element -- served by our own cached image route
  return <img src={`/api/images/${imageId}`} alt={name} loading="lazy" className={`object-cover ${className}`} />;
}
