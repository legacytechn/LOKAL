import Legal from "@/components/Legal";
import { TERMS } from "@/lib/legal";

export default function Terms() {
  return <Legal title="Terms of Service" text={TERMS} />;
}
