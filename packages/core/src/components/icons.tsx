import { Hammer, Laptop, Scissors, Camera, Shirt, GraduationCap, SprayCan, PartyPopper, Car, Truck, Droplets, Zap, BrickWall, Flower2, Wrench, Bike, Briefcase, type LucideIcon } from "lucide-react";
const MAP: Record<string, LucideIcon> = { hammer: Hammer, laptop: Laptop, scissors: Scissors, camera: Camera, shirt: Shirt, "graduation-cap": GraduationCap, "spray-can": SprayCan, "party-popper": PartyPopper, car: Car, truck: Truck, droplets: Droplets, zap: Zap, "brick-wall": BrickWall, "flower-2": Flower2, wrench: Wrench, bike: Bike };
export function CategoryIcon({ name, className }: { name?: string | null; className?: string }) {
  const I = (name && MAP[name]) || Briefcase;
  return <I className={className} aria-hidden="true" />;
}
