import { BrainColor } from "@/components/BrainColor";
import { getMe } from "@/lib/people";
import { requireUserId } from "@/lib/user";

export default async function BrainColorPage() {
  return <BrainColor me={await getMe(await requireUserId())} />;
}
