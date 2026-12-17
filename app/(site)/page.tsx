import { Hero } from "@/components/hero";
import { DivisorPerola } from "@/components/perola";

export default function HomePage(){
  return <>
    <Hero/>
    <DivisorPerola tone="light" width="min(18rem,60%)" className="my-6"/>
  </>;
}
