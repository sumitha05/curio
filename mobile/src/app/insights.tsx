import { InsightsView } from "@/components/InsightsView";
import { StackScreen } from "@/components/Screen";
import { Loading } from "@/components/ui";
import { type Insights as Found, useApi } from "@/lib/api";

/** What your brain is made of. */
export default function Insights() {
  const { data, error, reload } = useApi<Found>("/insights");
  return <StackScreen title="Insights">{data ? <InsightsView data={data} /> : <Loading error={error} retry={reload} />}</StackScreen>;
}
