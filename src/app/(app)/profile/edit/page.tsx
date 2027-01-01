import { EditProfile } from "@/components/EditProfile";
import { getMe } from "@/lib/people";
import { requireUserId } from "@/lib/user";

/** What others see of you, and whether they see anything at all. */
export default async function EditProfilePage() {
  return <EditProfile me={await getMe(await requireUserId())} />;
}
