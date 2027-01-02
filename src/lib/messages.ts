// What to say when something can't be done, by the code the server gives. The app says the same (mobile/src/lib/api.ts).
const MESSAGES: Record<string, string> = {
  "sign-in-failed": "Sign-in didn’t work. Please try again.",
  "account-refused": "That account can’t be used here. Try another one, and make sure its email address is confirmed.",
  offline: "Can’t reach Curio. Check your internet connection and try again.",
  title: "Add a title first.",
  "same-topic": "That’s the one you just added. What else does it make you wonder about?",
  "image-limit": "This topic has all the images it can hold (60).",
  "image-invalid": "That image couldn’t be used. Try a different one.",
  "not-found": "This no longer exists, or isn’t shared.",
  name: "Add your name first.",
  handle: "A username has 3 to 20 letters, numbers or _ and some words aren’t allowed.",
  "handle-taken": "Someone already has that username. Try another.",
  "comment-empty": "Write something first.",
  "profile-needed": "Add your name and username first, so others know who it’s from.",
  "too-many": "That’s a lot of comments at once. Try again in a few minutes.",
  "photo-space": "Your photos have filled the space Curio has for them. Delete some to add more.",
  "too-fast": "That’s a lot at once. Try again in an hour.",
};
export const messageFor = (code: string) => MESSAGES[code] ?? "Something went wrong. Please try again.";
