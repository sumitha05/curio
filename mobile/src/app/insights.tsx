import { InsightsView } from "@/components/InsightsView";
import { StackScreen } from "@/components/Screen";
import { Empty, Loading } from "@/components/ui";
import { type Insights as Found, useApi } from "@/lib/api";

/** What your brain is made of. */
export default function Insights() {
  const { data, error, reload } = useApi<Found>("/insights");
  return (
    <StackScreen title="Insights">
      {!data ? (
        <Loading error={error} retry={reload} />
      ) : data.enough ? (
        <InsightsView data={data} />
      ) : data.topics < data.needed ? (
        <Empty>{`Not enough ideas in here yet. Insights start at ${data.needed} topics of your own, and you have ${data.topics}. They show what you keep coming back to and how it all connects.`}</Empty>
      ) : (
        <Empty>You have enough topics. Now connect a few of them, or give some the same tag, and your patterns will show up here.</Empty>
      )}
    </StackScreen>
  );
}
