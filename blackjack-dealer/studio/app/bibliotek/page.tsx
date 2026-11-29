// Biblioteket (/bibliotek/): allt som lagras i repot, per slag, och raderingen på hans klick (components/bibliotek).
// Kartan läses av servern ur disken.
import type { Metadata } from "next";
import { BibliotekView } from "@/components/bibliotek/BibliotekView";

export const metadata: Metadata = { title: "Dealer Studio · Biblioteket" };

export default function Bibliotek() {
  return <BibliotekView />;
}
