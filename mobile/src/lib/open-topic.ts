import { useRouter } from "expo-router";
import type { Covered } from "@/components/Dots";
import { tap } from "./touch";

/** How tall the picture at the top of a topic's page is. */
export const HERO = 320;

/** Opens a topic's page, or with `shared` one in someone else's brain. It is told what is already known, so its picture and name slide in with it while the rest loads. */
export function useOpenTopic(shared = false) {
  const router = useRouter();
  return ({ id, title, image, dots, status, isMaster, exploreLater }: Covered & { id: string }) => {
    tap();
    router.push({ pathname: shared ? "/shared/[id]" : "/concept/[id]", params: { id, title, image: image ?? "", dots: dots ?? "", status, master: isMaster ? "1" : "", later: exploreLater ? "1" : "" } });
  };
}
