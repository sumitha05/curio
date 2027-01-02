import { useRouter } from "expo-router";
import { Check } from "lucide-react-native";
import { useState } from "react";
import { Pressable, ScrollView, Switch, View } from "react-native";
import { Avatar } from "@/components/People";
import { StackScreen } from "@/components/Screen";
import { Button, Field, Label, Loading, Notice, Txt } from "@/components/ui";
import { api, type Me, useApi } from "@/lib/api";
import { useAskBeforeClosing } from "@/lib/ask-before-closing";
import { DOT_SET } from "@/lib/halftone";
import { type Photo, pickPortrait, uploadPortrait } from "@/lib/photos";
import { useColor } from "@/lib/theme";
import { done, tick } from "@/lib/touch";
import { useAction } from "@/lib/use-action";

/** What others see of you, and whether they see anything at all. */
export default function EditProfile() {
  const { data, error, reload } = useApi<Me>("/me");
  const [first, setFirst] = useState<Me | null>(null); // what it was when this opened
  if (data && !first) setFirst(data);
  if (!first) {
    return (
      <StackScreen title="Your profile">
        <Loading error={error} retry={reload} />
      </StackScreen>
    );
  }
  return <Editor me={first} />;
}

function Editor({ me }: { me: Me }) {
  const color = useColor();
  const router = useRouter();
  const [name, setName] = useState(me.name);
  const [handle, setHandle] = useState(me.handle ?? "");
  const [bio, setBio] = useState(me.bio);
  const [avatar, setAvatar] = useState(me.avatar ?? "");
  const [photo, setPhoto] = useState<Photo | null>(null); // chosen here and not sent yet
  const [noPhotos, setNoPhotos] = useState(false);
  const [isPublic, setPublic] = useState(me.isPublic);
  const { busy, error, run } = useAction();
  const changed = name !== me.name || handle !== (me.handle ?? "") || bio !== me.bio || photo !== null || avatar !== (me.avatar ?? "") || isPublic !== me.isPublic;
  const allowClose = useAskBeforeClosing(changed, "Close without saving?", "Your changes will be lost.");

  async function save() {
    // Only what changed is sent, so an unfinished part doesn't stop the rest.
    const body = { ...(name !== me.name && { name }), ...(handle !== (me.handle ?? "") && { handle }), ...(bio !== me.bio && { bio }), ...(!photo && avatar !== (me.avatar ?? "") && { avatar }), isPublic };
    const sent = await run(async () => {
      if (photo) await uploadPortrait(photo);
      await api("/me", "PATCH", body);
    });
    if (!sent) return;
    done();
    allowClose();
    router.back();
  }

  async function choosePhoto() {
    setNoPhotos(false);
    try {
      const picked = await pickPortrait();
      if (picked) setPhoto(picked);
    } catch {
      setNoPhotos(true);
    }
  }

  const hasPhoto = photo !== null || avatar.startsWith("photo:");
  return (
    <StackScreen title="Your profile" action={<Button look="primary" title="Save" busy={busy} disabled={!changed} onPress={save} style={{ minHeight: 44 }} />}>
      {error && <Notice alert>{error}</Notice>}
      <View style={{ alignItems: "center" }}>
        <Avatar person={{ handle, avatar: avatar || null, color: me.brainColor }} size={112} preview={photo?.uri} />
      </View>
      {noPhotos && <Notice alert>Your photos couldn’t be opened.</Notice>}
      <Button look="tinted" title={hasPhoto ? "Change photo" : "Use a photo"} disabled={busy} onPress={choosePhoto} style={{ alignSelf: "center" }} />
      <ScrollView horizontal accessibilityRole="radiogroup" accessibilityLabel="Your picture" showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -20 }} contentContainerStyle={{ gap: 10, paddingHorizontal: 20 }}>
        {[{ id: "", name: "From your username" }, ...DOT_SET].map((one) => {
          const on = !photo && one.id === avatar;
          return (
            <Pressable key={one.id} accessibilityRole="radio" accessibilityLabel={one.name} accessibilityState={{ checked: on }} onPress={() => {
              tick();
              setPhoto(null);
              setAvatar(one.id);
            }}>
              <Avatar person={{ handle, avatar: one.id || null }} size={56} />
              {on && (
                <View style={{ position: "absolute", right: -2, bottom: -2, width: 22, height: 22, alignItems: "center", justifyContent: "center", borderRadius: 11, backgroundColor: color.fill }}>
                  <Check color={color.onFill} size={14} />
                </View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
      <View style={{ gap: 8 }}>
        <Label>Name</Label>
        <Field accessibilityLabel="Name" placeholder="What others call you" autoCorrect={false} maxLength={50} value={name} onChangeText={setName} />
      </View>
      <View style={{ gap: 8 }}>
        <Label>Username</Label>
        <Field accessibilityLabel="Username" placeholder="Such as maya_r" maxLength={20} autoCapitalize="none" autoCorrect={false} value={handle} onChangeText={(value) => setHandle(value.replace(/^@|\s/g, "").toLowerCase())} />
      </View>
      <View style={{ gap: 8 }}>
        <Label optional>About you</Label>
        <Field multiline accessibilityLabel="About you" placeholder="What are you curious about?" maxLength={200} value={bio} onChangeText={setBio} />
      </View>
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Txt bold size={16} style={{ flex: 1 }}>Share my brain</Txt>
          <Switch accessibilityLabel="Share my brain" value={isPublic} onValueChange={(value) => {
            tick();
            setPublic(value);
          }} trackColor={{ false: color.chip, true: color.fill }} thumbColor="#ffffff" />
        </View>
        <Txt tone="soft">{isPublic ? "Anyone can find your brain and read your topics, with their notes, photos and sources, in Curio and through your link." : "Your brain is private. Nobody else can see anything in it."}</Txt>
        <Txt size={14} tone="muted">Your email and Rabbit Holes are never shown. To keep one topic to yourself, open it and turn on “Only me”.</Txt>
      </View>
    </StackScreen>
  );
}
