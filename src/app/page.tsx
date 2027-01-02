import type { Metadata } from "next";
import { headers } from "next/headers";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { BrainStory } from "@/components/BrainStory";
import { Logo } from "@/components/Logo";
import release from "@/app-release.json";
import curios from "@/images/app-curios.png";
import recap from "@/images/app-recap.png";
import share from "@/images/app-share.png";
import visit from "@/images/app-visit.png";
import { getUserEmail } from "@/lib/user";
import styles from "./landing.module.css";

const MAKER = "Sumitha";
const title = "Curio: your curiosity has a shape";
const description = "Curio keeps the things you wonder about, and shows you how they connect. Free, for your phone and the web.";
// The picture that comes with a shared link is opengraph-image.jpg, next to this file.
export const metadata: Metadata = {
  title,
  description,
  authors: [{ name: MAKER }],
  openGraph: { title, description, url: "/", siteName: "Curio", type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

const SCREENS: { image: StaticImageData; alt: string; title: string; text: string }[] = [
  { image: curios, alt: "Curio’s list of Rabbit Holes and trails", title: "Every trail you followed", text: "Your big topics, and everything each one led to." },
  { image: recap, alt: "The opening page of a yearly recap", title: "A year of wondering", text: "Recaps show what you explored each month and year, and what you went deepest into." },
  { image: share, alt: "A note made into a picture", title: "Too good to keep quiet", text: "Turn any note into a picture and send it to someone who’d love it." },
  { image: visit, alt: "Another person’s brain, in green", title: "Look inside other brains", text: "Visit people who share theirs. Yours stays private until you say so." },
];

/** What someone sees who doesn't know Curio yet. */
export default async function Home() {
  const signedIn = (await getUserEmail()) !== null;
  const email = process.env.CONTACT_EMAIL;
  const web = signedIn ? "/universe" : "/welcome";
  const asked = await headers();
  const phone = /iPhone|iPod/.test(asked.get("user-agent") ?? "") ? "iphone" : /Android/.test(asked.get("user-agent") ?? "") ? "android" : null;
  // A phone is offered its own way first, and only that one at the top.
  const android = <a key="android" href={release.url} className={`btn ${phone === "iphone" ? "btn-outline" : "btn-primary"} ${styles.big}`}>Get the Android app</a>;
  const iphone = <button key="iphone" type="button" popoverTarget="iphone" className={`btn ${phone === "iphone" ? "btn-primary" : "btn-outline"} ${styles.big}`}>Get it on iPhone</button>;
  const browser = <Link key="web" href={web} className={`btn btn-outline ${styles.big}`}>{signedIn ? "Open your brain" : "Use it on the web"}</Link>;
  const start = phone === "iphone" ? [iphone, browser] : phone === "android" ? [android, browser] : [android, iphone, browser];
  const every = phone === "iphone" ? [iphone, android, browser] : [android, iphone, browser];
  return (
    <div className={styles.page}>
      <header className={styles.top}>
        <Link href="/">
          <Logo className="size-8 text-accent" />
          <span className="display text-[28px] leading-8">Curio</span>
        </Link>
        <Link href={signedIn ? "/universe" : "/signin"}>{signedIn ? "Open your brain" : "Sign in"}</Link>
      </header>
      <main>
        <BrainStory start={start} signedIn={signedIn} />

        <section className={styles.shown}>
          <h2>Then it gives something back</h2>
          <ul data-calm className={styles.screens}>
            {SCREENS.map(({ image, alt, title, text }) => (
              <li key={title}>
                <Image src={image} alt={alt} sizes="(max-width: 899px) 66vw, 22vw" />
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section data-calm className={styles.end}>
          <h2>Go on, wonder</h2>
          <p>Curio is free, and everything in it is open to everyone.</p>
          <div className={styles.get}>{every}</div>
          <p className={styles.note}>{`Android app, version ${release.version}, ${Math.round(release.size / 1e6)} MB. Your phone may ask if you trust it, because it doesn’t come from the Play Store.`}</p>
          <footer>
            <p>Imagined by {MAKER}, and built together with AI.</p>
            {email && <a href={`mailto:${email}?subject=${encodeURIComponent("About Curio")}`}>Say hi to the mind behind Curio</a>}
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </footer>
        </section>
      </main>
      <div id="iphone" popover="auto" className={styles.iphone} aria-labelledby="iphone-title">
        <h2 id="iphone-title">Curio on your iPhone</h2>
        <ol>
          <li>Open <strong>{asked.get("host")}</strong> in Safari on your iPhone.</li>
          <li>Tap Share. In newer versions of Safari it’s behind the ••• button.</li>
          <li>Choose “Add to Home Screen”.</li>
        </ol>
        <p>Curio then has its own icon and fills the screen. It isn’t in the App Store yet.</p>
        <button type="button" popoverTarget="iphone" popoverTargetAction="hide" className={`btn btn-primary ${styles.big}`}>Got it</button>
      </div>
    </div>
  );
}
