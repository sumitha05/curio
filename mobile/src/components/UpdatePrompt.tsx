import { useRef, useState } from "react";
import { Modal, View, StyleSheet } from "react-native";
import { makeStyles } from "@/lib/theme";
import { installUpdate, useUpdate } from "@/lib/update";
import { Logo } from "./Logo";
import { Button, Notice, Title, Txt } from "./ui";

/** Pops up when a newer version of Curio is ready. */
export function UpdatePrompt() {
  const { release, dismiss } = useUpdate();
  const styles = useStyles();
  const [progress, setProgress] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const download = useRef<AbortController | null>(null);
  if (!release) return null;

  async function update() {
    if (!release) return;
    const abort = new AbortController();
    download.current = abort;
    setFailed(false);
    setProgress(0);
    try {
      await installUpdate(release, setProgress, abort.signal);
    } catch {
      if (!abort.signal.aborted) setFailed(true);
    } finally {
      setProgress(null);
    }
  }

  function close() {
    download.current?.abort();
    setFailed(false);
    dismiss();
  }

  const percent = Math.round((progress ?? 0) * 100);
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
      <View style={styles.backdrop}>
        <View accessibilityViewIsModal style={styles.card}>
          <View style={styles.header}>
            <Logo size={44} color="#ffffff" />
            <View style={{ flex: 1 }}>
              <Title size={28} style={styles.title}>Update available</Title>
              <Txt tone="onFillSoft">Curio {release.version}</Txt>
            </View>
          </View>
          <View style={{ gap: 16, padding: 20 }}>
            {release.notes !== "" && <Txt>{release.notes}</Txt>}
            {failed && <Notice alert>The update couldn’t be downloaded. Check your internet connection and try again.</Notice>}
            {progress === null ? (
              <Button look="primary" title={failed ? "Try again" : "Download and install"} onPress={update} />
            ) : (
              <View style={{ gap: 8 }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: percent }}>
                <Txt bold>{percent < 100 ? `Downloading… ${percent}%` : "Opening the installer…"}</Txt>
                <View style={styles.track}>
                  <View style={[styles.done, { width: `${percent}%` }]} />
                </View>
              </View>
            )}
            <Button look="quiet" title={progress === null ? "Later" : "Cancel"} onPress={close} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((color) =>
  StyleSheet.create({
    backdrop: { flex: 1, justifyContent: "center", padding: 24, backgroundColor: "#000000b3" },
    card: { width: "100%", maxWidth: 420, alignSelf: "center", overflow: "hidden", borderRadius: 24, borderWidth: 1, borderColor: color.line, backgroundColor: color.panel },
    header: { flexDirection: "row", alignItems: "center", gap: 16, padding: 20, backgroundColor: color.fill },
    title: { color: color.onFill },
    track: { height: 8, overflow: "hidden", borderRadius: 4, backgroundColor: color.chip },
    done: { height: 8, borderRadius: 4, backgroundColor: color.accent },
  }),
);
