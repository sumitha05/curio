import { useRouter } from "expo-router";
import { EXAMPLE, InsightsView } from "@/components/InsightsView";
import { StackScreen } from "@/components/Screen";
import { Button, Loading, Notice } from "@/components/ui";
import { ApiError, type Insights as Found, useApi } from "@/lib/api";

/** What your brain is made of. Without Pro, it shows an example. */
export default function Insights() {
  const router = useRouter();
  const { data, error, reload } = useApi<Found>("/insights");
  const closed = !data && error instanceof ApiError && error.code === "pro-needed";
  return (
    <StackScreen title="Insights">
      {closed && (
        <>
          <Notice>This is an example. With Curio Pro, you see your own brain here.</Notice>
          <Button look="primary" title="See Curio Pro" onPress={() => router.push("/pro")} />
          <InsightsView example data={EXAMPLE} />
        </>
      )}
      {!data && !closed && <Loading error={error} retry={reload} />}
      {data && <InsightsView data={data} />}
    </StackScreen>
  );
}
