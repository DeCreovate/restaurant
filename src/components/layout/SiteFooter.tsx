import { OpeningHours } from "@/components/layout/OpeningHours";
import { Container } from "@/components/ui/Container";
import type { RestaurantSettings } from "@/server/settings";

export function SiteFooter({ settings }: { settings: RestaurantSettings }) {
  const mapLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings.address)}`;
  return (
    <footer id="contact" className="no-print mt-20 bg-leaf-deep text-white">
      <Container className="grid gap-10 py-14 sm:grid-cols-3">
        <div>
          <h2 className="text-xl">{settings.name}</h2>
          <p className="mt-2 text-white/80">{settings.tagline}</p>
        </div>
        <div>
          <h2 className="text-lg">Find us</h2>
          <address className="mt-2 text-white/80 not-italic">
            {settings.address}
            <br />
            {settings.phone}
            <br />
            {settings.email}
          </address>
          <a href={mapLink} target="_blank" rel="noreferrer" className="mt-2 inline-block underline">Open in Google Maps</a>
        </div>
        <div>
          <h2 className="text-lg">Opening hours</h2>
          <div className="mt-2 text-white/80"><OpeningHours hours={settings.openingHours} /></div>
        </div>
      </Container>
    </footer>
  );
}
