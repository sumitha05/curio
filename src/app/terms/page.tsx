import type { Metadata } from "next";
import { connection } from "next/server";
import { Contact, TextPage } from "@/components/TextPage";

export const metadata: Metadata = { title: "Using Curio", description: "The few rules for using Curio." };

export default async function TermsPage() {
  await connection();
  return (
    <TextPage title="Using Curio" updated="1 January 2027">
      <p>Curio is a free app made by a small team. By using it, you agree to this.</p>
      <section>
        <h2>What you write is yours</h2>
        <p>Curio only stores it, and shows it to others when you choose to share it. Share only what you made or may share.</p>
      </section>
      <section>
        <h2>Be kind</h2>
        <p>Don’t use Curio to hurt, threaten or mislead people, to send spam, or for anything illegal. Don’t try to break it or get into someone else’s account. You can report and block people in the app. Things that break these rules can be removed, and so can accounts.</p>
      </section>
      <section>
        <h2>No promises</h2>
        <p>Curio comes as it is. It may change, be down for a while or stop, and things can go wrong, so keep a copy of anything you can’t afford to lose. Supporting Curio is a gift and doesn’t buy anything.</p>
      </section>
      <section>
        <h2>Questions</h2>
        <p>Write to <Contact />. How your data is handled is on the <a href="/privacy" className="text-accent underline">privacy page</a>.</p>
      </section>
    </TextPage>
  );
}
