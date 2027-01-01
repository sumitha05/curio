import type { Metadata } from "next";
import { connection } from "next/server";
import { Contact, TextPage } from "@/components/TextPage";

export const metadata: Metadata = { title: "Privacy in Curio", description: "What Curio keeps about you, who can see it, and how to delete it." };

export default async function PrivacyPage() {
  await connection(); // the contact comes from the settings, which are read when the page is opened
  return (
    <TextPage title="Privacy" updated="1 January 2027">
      <p>Curio keeps what you write so you can find it again. It has no ads and no tracking, and your data is never sold.</p>
      <section>
        <h2>What Curio keeps</h2>
        <ul>
          <li>Your email address, which Google or GitHub gives when you sign in. It is how Curio knows your account. Curio never sees your password.</li>
          <li>What you add: topics, notes, photos, tags, links, connections and how your revisions went.</li>
          <li>Your profile, if you make one: name, username, a few words about you, a picture and a colour.</li>
          <li>What you do with others: who you follow or block, and your likes, comments and reports.</li>
        </ul>
      </section>
      <section>
        <h2>Who can see it</h2>
        <p>Your topics are private until you turn on sharing in your profile. Then anyone with the link can see your profile and your topics, apart from Rabbit Holes and topics marked “Only me”. Others can see your comments, with your name and picture. Your email address is never shown to others.</p>
        <p>Whoever runs Curio can reach the database. They only look at what you wrote when that is needed to fix a problem, to handle a report or because the law asks for it.</p>
      </section>
      <section>
        <h2>Where it is kept</h2>
        <p>The website runs on Vercel and the database on Neon. Both keep the data on Curio’s behalf, and Vercel also keeps short technical logs, such as the address a request came from. Sign-in goes through Google or GitHub.</p>
      </section>
      <section>
        <h2>On your phone</h2>
        <p>The app stays signed in with a key kept on your phone. It also keeps a copy of your topics and notes there, so they open without internet, and removes it when you sign out. It uses the camera and your photos only when you add a picture, and the microphone only while you speak a note. Reminders are made on the phone itself. When you share a link to Curio, your phone opens that page to find its title.</p>
        <p>When you speak a note, your phone or browser turns it into words, and the company that makes it, such as Google or Apple, may process the sound to do so. Curio only gets the words, never the sound.</p>
        <p>The website uses a few cookies: to keep you signed in, and to remember whether you like it light or dark, your time zone and which recaps you opened.</p>
      </section>
      <section>
        <h2>Deleting it</h2>
        <p>You can change or delete anything you added. To delete everything, open Settings, in the app or on the website, and choose “Delete account”. It is removed from Curio right away, and from backups after a short while. If someone reported something you wrote, a copy of that text stays with the report.</p>
      </section>
      <section>
        <h2>Age, changes and questions</h2>
        <p>Curio is for people of 13 and older. If this page changes in a way that matters, the date above changes too. To ask something, or to get a copy of your data, write to <Contact />.</p>
      </section>
    </TextPage>
  );
}
