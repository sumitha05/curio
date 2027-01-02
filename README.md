# Curio

**A map of everything you're curious about.**

You read about black holes, which leads to pulsars, which leads to how Polynesian sailors crossed an ocean by the stars. A week later you remember one fact and none of the path. Curio keeps the path: every topic you explore becomes a point around a 3D brain, joined to what led you there.

It's an Android app and a website, free to use.

**[Open the website](https://curio-ashen-sigma.vercel.app)** or **[download the Android app](https://vffn02qpgr5w1zvu.public.blob.vercel-storage.com/android/Curio-0.10.0-kkBvaPaICXkVfdldALH2rBuWf9EqZl.apk)** (it offers newer versions by itself)

<p align="center">
  <img src="docs/screenshots/brain.gif" width="360" alt="A brain made of dots turns slowly, with topics such as Octopus minds and Silk Road connected around it">
</p>

## What you can do with it

**Catch a thought in seconds.** Type it, paste a link, add a photo, or share a page to Curio from another app. Say what you were exploring when it came up, and it's connected.

**See how your interests fit together.** The brain turns as you drag it. Tap a topic to bring it to the front with everything it's connected to.

**Follow your trails.** Curios lists your main topics and what each one led to. Things you want to look into later wait in Rabbit Holes.

<p align="center">
  <img src="docs/screenshots/brain.png" width="240" alt="The Brain page, with topics around a 3D brain">
  <img src="docs/screenshots/curios.png" width="240" alt="The Curios page, with Rabbit Holes and trails">
  <img src="docs/screenshots/topic.png" width="240" alt="A topic about black holes, with tags and dated notes">
</p>

**Remember what you found.** Once you have ten main topics, Curio suggests one to revise, and waits longer each time you remember it.

**Look back.** Monthly and yearly recaps show what you explored. Insights show what you keep returning to and what holds your brain together.

<p align="center">
  <img src="docs/screenshots/recap.png" width="240" alt="The opening page of a 2026 recap">
  <img src="docs/screenshots/insights.png" width="240" alt="Insights, with the most used tags and most connected topics">
  <img src="docs/screenshots/share.png" width="240" alt="A note about black holes as a picture to share">
</p>

**Visit other brains.** Your brain is private until you choose to share it. Then others can look around, follow you, like topics and comment. Any single topic can stay "Only me".

<p align="center">
  <img src="docs/screenshots/visit.png" width="240" alt="Someone else's brain, in green">
  <img src="docs/screenshots/profile.png" width="240" alt="A profile with topics, followers and likes">
  <img src="docs/screenshots/brain-light.png" width="240" alt="The Brain page in the light theme">
</p>

<sub>The people and topics in these pictures are made up.</sub>

## How it's built

| | |
|---|---|
| **Website and API** | Next.js 16, React 19, Tailwind CSS 4, hosted on Vercel |
| **Android app** | Expo 58, React Native, Reanimated |
| **Data** | Postgres on Neon, with Drizzle ORM |
| **Sign-in** | Google and GitHub, with Auth.js |

Some parts that were interesting to make:

- **The brain** is thousands of dots on a 3D shape, drawn directly with WebGL. The website and the app share [the same code](src/lib/brain-3d.ts).
- **The layout** places topics in 3D so that none cover each other from the front, and keeps them tidy as the brain turns. The same brain always gives [the same layout](src/lib/graph.ts).
- **Staying smooth** with hundreds of topics: Curio shows [the most connected ones](src/lib/in-view.ts), and brings in the rest when you search for them.
- **Privacy** has one door: [a single file](src/lib/people.ts) reads other people's things, so the rules about what is shown are all in one place.
- **The pictures made of dots** are [worked out from a topic's name](mobile/src/lib/halftone.ts), so each one keeps its own.

## Find your way around

```
src/           the website, and the API the app uses
mobile/        the Android app
drizzle/       database changes, in order
docs/          notes for running and deploying it
```

To run it, see [the development notes](docs/development.md). It starts with a local database and a test user, so there is nothing to set up.

## Using this code

The code is here to show how Curio is made. It isn't open source: please read it and learn from it, but don't copy, change or publish it without asking. See [LICENSE](LICENSE).
