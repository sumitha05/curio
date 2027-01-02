import { Check, ChevronLeft } from "lucide-react-native";
import { type ReactNode, useEffect, useEffectEvent, useRef, useState } from "react";
import { BackHandler, Keyboard, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, type TextInputInstance, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Brain } from "@/components/Brain";
import { Logo } from "@/components/Logo";
import { GitHubMark, GoogleMark } from "@/components/Marks";
import { NewDot } from "@/components/NewDot";
import { Button, Field, Label, Notice, Title, Txt } from "@/components/ui";
import { api, ApiError, messageFor, SITE } from "@/lib/api";
import { asHandle, firstName, handleFrom, IDEAS, leadsTo } from "@/lib/first-steps";
import { BIG_GLIDE, GLIDE, iosEasing } from "@/lib/motion";
import { type Pose, REST } from "@/lib/orbit";
import { type Method, type Session, useSession } from "@/lib/session";
import { useColor } from "@/lib/theme";
import { done, tick } from "@/lib/touch";

type Step = "hello" | "you" | "first" | "next" | "grown" | "join";
const ASKED: Step[] = ["you", "first", "next", "grown"];

const comes = (delay: number) => FadeInDown.duration(650).delay(delay).easing(iosEasing);
const GOES = FadeOut.duration(220);
const MOVES = LinearTransition.duration(500).easing(iosEasing);

/**
 * What someone who isn't signed in sees first. One brain stays on the screen all the way: it starts big, makes room for a name,
 * and then the first two topics fly into it. They sign in at the end, which is when all of it is kept.
 */
export default function Welcome() {
  const color = useColor();
  const insets = useSafeAreaInsets();
  const { session, signIn, endWelcome } = useSession();
  const [step, setStep] = useState<Step>(session ? "you" : "hello"); // someone new who signed in first is only asked the rest
  const [name, setName] = useState("");
  const [given, setGiven] = useState(""); // the name the field starts with, for who comes back to it
  const [typed, setTyped] = useState<string | null>(null); // the username, once it is not the one made from the name
  const handle = typed ?? handleFrom(name);
  // The fields keep their own text, so drawing the page again never gets in the way of typing.
  const [words, setWords] = useState("");
  const [idea, setIdea] = useState<{ words: string; count: number } | null>(null); // one that was picked starts the field again
  const [topics, setTopics] = useState<string[]>([]); // what reached the brain
  const [flying, setFlying] = useState<string | null>(null);
  const [busy, setBusy] = useState<Method | "keep" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [slot, setSlot] = useState<Slot | null>(null);
  const problem = useUsername(handle);
  const username = useRef<TextInputInstance>(null);
  const keyboard = useKeyboardOpen();
  const [first, second] = topics;
  const resting = flying !== null || (step === "first" && topics.length > 0) || (step === "next" && topics.length > 1);
  const steps: Step[] = session ? ASKED : [...ASKED, "join"];
  const suggestions = step === "first" ? IDEAS : step === "next" ? leadsTo(first) : [];

  function go(next: Step) {
    Keyboard.dismiss(); // so all of the brain can be seen
    setError(null);
    setWords("");
    setIdea(null);
    setGiven(name);
    setStep(next);
  }
  function add() {
    const title = words.trim();
    if (first?.toLowerCase() === title.toLowerCase()) return setError(messageFor(new ApiError("same-topic", 400)));
    Keyboard.dismiss();
    setError(null);
    setFlying(title);
  }
  function land() {
    if (!flying) return;
    done();
    setTopics([...topics, flying]);
    setFlying(null);
    setTimeout(() => go(step === "first" ? "next" : "grown"), 900); // time to see it arrive
  }

  /** Keeps everything that was entered, and opens the brain. */
  async function keep() {
    setBusy("keep");
    setError(null);
    try {
      await api("/welcome", "POST", { name, handle, topics });
      endWelcome();
    } catch (e) {
      if (e instanceof ApiError && ["name", "handle", "handle-taken"].includes(e.code)) go("you"); // such as when someone else was faster
      setError(messageFor(e));
    } finally {
      setBusy(null);
    }
  }
  async function join(method: Method) {
    setBusy(method);
    setError(null);
    try {
      // Someone who already had an account keeps their name, and finds the topics in their brain.
      const known = ({ welcome }: Session) => (welcome || !first ? Promise.resolve() : api("/welcome", "POST", { topics }).catch(() => {}));
      const next = await signIn(method, known);
      if (next?.welcome) {
        if (name.trim()) await keep();
        else go("you");
      }
    } catch (e) {
      setError(messageFor(e));
    } finally {
      setBusy(null);
    }
  }

  const ready = step === "you" ? name.trim() !== "" && handle !== "" && !problem : step === "first" || step === "next" ? words.trim() !== "" && !resting : true;
  function next() {
    if (!ready || busy) return;
    if (step === "hello") go("you");
    else if (step === "you") {
      if (session && first) keep();
      else go(first ? "grown" : "first");
    } else if (step === "grown") {
      if (session) keep();
      else go("join");
    } else add();
  }
  // Only what was not one of the ideas has nothing to suggest, so that can be left open.
  const skip = resting ? null : step === "first" ? () => (session ? keep() : go("join")) : step === "next" && suggestions.length === 0 ? () => go("grown") : null;
  const back = busy || resting ? null : step === "you" && !session ? () => go("hello") : step === "first" ? () => go("you") : step === "join" && !session ? () => go(first ? "grown" : name ? "first" : "hello") : null;

  const onBack = useEffectEvent(() => {
    back?.();
    return back !== null || resting;
  });
  useEffect(() => {
    const listener = BackHandler.addEventListener("hardwareBackPress", () => onBack());
    return () => listener.remove();
  }, []);

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, overflow: "hidden", backgroundColor: color.bg, paddingTop: insets.top }}>
      <Stage slot={slot} look={flying || first ? "around" : step === "hello" || step === "join" ? "big" : "small"} topics={topics} flying={flying} onLand={land} />
      <View style={{ height: 48, flexDirection: "row", alignItems: "center", paddingHorizontal: 24 }}>
        {back && (
          <Animated.View entering={FadeIn.duration(300)} exiting={GOES} style={{ marginLeft: -14 }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={back} style={({ pressed }) => ({ width: 44, height: 44, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.5 : 1 })}>
              <ChevronLeft color={color.soft} size={26} />
            </Pressable>
          </Animated.View>
        )}
        {steps.includes(step) && (name !== "" || step !== "join") && (
          <Animated.View layout={MOVES} entering={FadeIn.duration(500)} exiting={GOES} accessible accessibilityLabel={`Step ${steps.indexOf(step) + 1} of ${steps.length}`} style={{ flexDirection: "row", gap: 7 }}>
            {steps.map((one, i) => (
              <Marker key={one} wide={one === step} on={i <= steps.indexOf(step)} />
            ))}
          </Animated.View>
        )}
      </View>
      {step === "hello" && (
        <Animated.View entering={comes(300)} exiting={GOES} style={{ gap: 6, paddingHorizontal: 28 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
            <Logo size={58} color={color.accent} />
            <Title size={76}>Curio</Title>
          </View>
          <Txt size={18} tone="soft">Make curiosity visible, interconnected and reusable.</Txt>
        </Animated.View>
      )}
      {/* The brain goes where this leaves room for it. */}
      <View pointerEvents="none" onLayout={({ nativeEvent: { layout } }) => setSlot({ y: layout.y, height: layout.height })} style={{ flexGrow: 1, flexShrink: 0, flexBasis: keyboard ? 84 : 110, marginVertical: keyboard ? 2 : 8 }} />
      {step !== "hello" && (
        <ScrollView keyboardShouldPersistTaps="handled" alwaysBounceVertical={false} style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 10 }}>
          <Animated.View key={step} entering={comes(380)} pointerEvents={resting ? "none" : "auto"} style={{ gap: 18, opacity: resting ? 0 : 1 }}>
            {step === "you" && (
              <>
                <View style={{ gap: 8 }}>
                  <Label>Name</Label>
                  <Field defaultValue={given} accessibilityLabel="Name" autoComplete="name" autoCorrect={false} maxLength={50} returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => username.current?.focus()} onChangeText={setName} />
                </View>
                <View style={{ gap: 8 }}>
                  <Label>Username</Label>
                  <Field ref={username} returnKeyType="go" submitBehavior="submit" onSubmitEditing={next} accessibilityLabel="Username" placeholder="Such as maya_r" maxLength={20} autoCapitalize="none" autoCorrect={false} value={handle} onChangeText={(value) => setTyped(asHandle(value))} />
                  <View accessibilityLiveRegion="polite" style={{ minHeight: 20, flexDirection: "row", alignItems: "center", gap: 6 }}>
                    {problem === null && <Check color={color.accent} size={15} />}
                    <Txt size={13} tone={problem ? "personal" : "muted"} style={{ flexShrink: 1 }}>
                      {problem ? messageFor(new ApiError(problem, 400)) : problem === null ? `@${handle} is free` : "Your brain stays private until you choose to share it."}
                    </Txt>
                  </View>
                </View>
              </>
            )}
            {step === "first" && <Words title={firstName(name) ? `What are you curious about, ${firstName(name)}?` : "What are you curious about?"}>Anything you’ve been meaning to look into, big or small.</Words>}
            {step === "next" && <Words title="One thing leads to another">{`What does “${first}” make you wonder about?`}</Words>}
            {(step === "first" || step === "next") && (
              <Field key={idea?.count} defaultValue={idea?.words} accessibilityLabel={step === "first" ? "What are you curious about?" : "What does it make you wonder about?"} placeholder={step === "first" ? "A topic or a question" : "The next question"} maxLength={200} returnKeyType="done" submitBehavior="submit" onSubmitEditing={next} onChangeText={setWords} />
            )}
            {suggestions.length > 0 && (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {suggestions.map((one) => (
                  <Pressable key={one} accessibilityRole="button" onPress={() => {
                    tick();
                    setWords(one);
                    setIdea({ words: one, count: (idea?.count ?? 0) + 1 });
                  }} style={({ pressed }) => ({ minHeight: 40, justifyContent: "center", borderRadius: 20, paddingHorizontal: 16, backgroundColor: pressed ? color.chip : color.raised })}>
                    <Txt size={14} tone="soft">{one}</Txt>
                  </Pressable>
                ))}
              </View>
            )}
            {step === "grown" && (
              <Words title={second ? "That’s how it grows" : "Your brain has begun"}>
                {second && `“${first}” led you to “${second}”, and your brain remembers the way.\n`}When something makes you curious, tap + and add it.
              </Words>
            )}
            {step === "join" && (name ? <Words title="Keep your brain">Connect an account, and it’s there on your phone and on the web.</Words> : <Words title="Welcome back">Use the account you signed in with before.</Words>)}
          </Animated.View>
        </ScrollView>
      )}
      {/* Outside of what scrolls, so the keyboard never covers it. */}
      <View pointerEvents={resting ? "none" : "auto"} style={{ gap: 12, paddingHorizontal: 24, paddingTop: 8, paddingBottom: keyboard ? 12 : insets.bottom + 12, opacity: resting ? 0 : 1 }}>
        {error && <Notice alert>{error}</Notice>}
        {step === "join" ? (
          <Animated.View key="join" entering={comes(460)} style={{ gap: 12 }}>
            <Button look="primary" icon={<GoogleMark />} title="Continue with Google" busy={busy === "google" || busy === "keep"} disabled={busy !== null} onPress={() => join("google")} style={{ minHeight: 54 }} />
            <Button look="tinted" icon={<GitHubMark color={color.accent} />} title="Continue with GitHub" busy={busy === "github"} disabled={busy !== null} onPress={() => join("github")} style={{ minHeight: 54 }} />
            <Txt size={13} tone="muted" style={{ textAlign: "center", lineHeight: 20 }}>
              By continuing, you agree to the <Txt size={13} tone="accent" accessibilityRole="link" onPress={() => Linking.openURL(`${SITE}/terms`)}>terms</Txt> and the <Txt size={13} tone="accent" accessibilityRole="link" onPress={() => Linking.openURL(`${SITE}/privacy`)}>privacy policy</Txt>.
            </Txt>
          </Animated.View>
        ) : (
          <View key="go" style={{ gap: 2 }}>
            <Button look="primary" title={step === "first" || step === "next" ? "Add it to my brain" : step === "grown" && session ? "Open my brain" : "Continue"} busy={busy !== null} disabled={!ready} onPress={next} style={{ minHeight: 54 }} />
            {/* This room is kept even when it is empty, so the button above stays where it is. The keyboard needs it, though. */}
            {!keyboard && (
              <View style={{ height: 48 }}>
                {step === "hello" && <Below title="I already have an account" onPress={() => go("join")} />}
                {skip && <Below title="Skip" onPress={skip} />}
              </View>
            )}
          </View>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

/** A second choice under the big button: only words. */
function Below({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Animated.View entering={FadeIn.duration(400).delay(250)} exiting={GOES}>
      <Button look="quiet" title={title} onPress={onPress} style={{ minHeight: 48 }} />
    </Animated.View>
  );
}

function Words({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: 4 }}>
      <Title size={36} style={{ lineHeight: 41 }}>{title}</Title>
      <Txt size={16} tone="soft" style={{ lineHeight: 24 }}>{children}</Txt>
    </View>
  );
}

function Marker({ wide, on }: { wide: boolean; on: boolean }) {
  const color = useColor();
  const size = useAnimatedStyle(() => ({ width: withTiming(wide ? 24 : 7, GLIDE) }));
  return <Animated.View style={[{ height: 7, borderRadius: 4, backgroundColor: on ? color.accent : color.chip }, size]} />;
}

const HIGH = 300;
const FIRST = { x: 0.24, y: 0.13 };
const SECOND = { x: 0.76, y: 0.25 };
const SURFACE = { x: 0.42, y: 0.46 }; // where the brain begins
const MIDDLE = { x: 0.5, y: 0.56 };
const LOWER = 30; // once there is something around it, the brain makes room
const TALL = 0.86; // how high the brain is for its width

/** The room left for the brain between the top of the screen and the words. */
type Slot = { y: number; height: number };

/** The brain with what was added around it. It is always the same one, and glides to each new place and size. */
function Stage({ slot, look, topics, flying, onLand }: { slot: Slot | null; look: "big" | "small" | "around"; topics: string[]; flying: string | null; onLand: () => void }) {
  const window = useWindowDimensions().width;
  const width = Math.min(400, window - 48);
  const full = Math.min(420, window - 32);
  const pose = useSharedValue<Pose>(REST);
  const still = useReducedMotion();
  const top = useSharedValue(0);
  const fit = useSharedValue(1); // everything gets smaller while the keyboard is open
  const size = useSharedValue(1);
  const lower = useSharedValue(0);
  const shown = useRef<{ look: string; until: number } | null>(null); // how it looked before, and when its last big move ends
  useEffect(() => {
    if (!slot) return;
    const big = look === "big";
    const before = shown.current;
    const now = Date.now();
    const until = before && before.look !== look ? now + BIG_GLIDE.duration : (before?.until ?? 0);
    // The room changes just after a step does, which is still part of the same big move.
    const to = now < until ? BIG_GLIDE : { duration: 500, easing: iosEasing };
    const move = (value: number) => (!before || still ? value : withTiming(value, to));
    top.set(move(slot.y + slot.height / 2 - HIGH / 2));
    fit.set(move(big ? 1 : Math.min(1, slot.height / HIGH)));
    size.set(move((big ? Math.min(full, slot.height / TALL) : look === "small" ? 250 : 180) / full));
    lower.set(move(big ? HIGH / 2 - MIDDLE.y * HIGH : look === "small" ? 0 : LOWER));
    shown.current = { look, until };
  }, [slot, look, full, still, top, fit, size, lower]);
  const scene = useAnimatedStyle(() => ({ transform: [{ translateY: top.get() }, { scale: fit.get() }] }));
  const brain = useAnimatedStyle(() => ({ transform: [{ translateY: lower.get() }, { scale: size.get() }] }));
  useEffect(() => {
    if (flying && still) onLand();
  }, [flying, still, onLand]);
  const at = ({ x, y }: { x: number; y: number }) => ({ x: x * width, y: y * HIGH });
  return (
    <Animated.View pointerEvents="box-none" style={[{ position: "absolute", top: 0, left: (window - width) / 2, width, height: HIGH, opacity: slot ? 1 : 0 }, scene]}>
      <Animated.View style={[{ position: "absolute", left: (width - full) / 2, top: MIDDLE.y * HIGH - (full * TALL) / 2 }, brain]}>
        <Brain width={full} height={full * TALL} pose={pose} facing={null} landed={topics.length} onTap={() => {}} label="A brain made of dots" />
      </Animated.View>
      {topics[0] && <Line from={at(FIRST)} to={at(SURFACE)} />}
      {topics[1] && <Line from={at(FIRST)} to={at(SECOND)} />}
      {topics[0] && <Pill title={topics[0]} {...at(FIRST)} />}
      {topics[1] && <Pill title={topics[1]} {...at(SECOND)} />}
      {flying && !still && <NewDot key={flying} width={width} from={HIGH + 60} to={MIDDLE.y * HIGH + LOWER} onLand={onLand} />}
    </Animated.View>
  );
}

type Point = { x: number; y: number };

function Line({ from, to }: { from: Point; to: Point }) {
  const color = useColor();
  const long = Math.hypot(to.x - from.x, to.y - from.y);
  const drawn = useSharedValue(0);
  useEffect(() => {
    drawn.value = withTiming(1, { duration: 800, easing: iosEasing });
  }, [drawn]);
  const size = useAnimatedStyle(() => ({ width: long * drawn.value }));
  return <Animated.View style={[{ position: "absolute", left: from.x, top: from.y - 1, height: 2, backgroundColor: color.accent, opacity: 0.55, transformOrigin: "left center", transform: [{ rotate: `${Math.atan2(to.y - from.y, to.x - from.x)}rad` }] }, size]} />;
}

function Pill({ title, x, y }: Point & { title: string }) {
  const color = useColor();
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: x - 90, top: y - 19, width: 180, alignItems: "center" }}>
      <Animated.View entering={ZoomIn.duration(500).easing(iosEasing)} style={{ maxWidth: 156, height: 38, justifyContent: "center", borderRadius: 16, paddingHorizontal: 15, backgroundColor: color.tint }}>
        <Txt bold size={14} numberOfLines={1}>{title}</Txt>
      </Animated.View>
    </View>
  );
}

/** Whether the keyboard is open. */
function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const ios = Platform.OS === "ios";
    const shown = Keyboard.addListener(ios ? "keyboardWillShow" : "keyboardDidShow", () => setOpen(true));
    const hidden = Keyboard.addListener(ios ? "keyboardWillHide" : "keyboardDidHide", () => setOpen(false));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  return open;
}

/** What is wrong with a username: a code, null when it is free, or undefined while that isn't known. */
function useUsername(handle: string) {
  const [known, setKnown] = useState<{ handle: string; problem: string | null } | null>(null);
  useEffect(() => {
    if (!handle) return;
    let old = false;
    const timer = setTimeout(() => {
      api<{ problem: string | null }>(`/handle?name=${encodeURIComponent(handle)}`).then(
        ({ problem }) => !old && setKnown({ handle, problem }),
        () => {}, // saving says it too
      );
    }, 450);
    return () => {
      old = true;
      clearTimeout(timer);
    };
  }, [handle]);
  return known?.handle === handle ? known.problem : undefined;
}
