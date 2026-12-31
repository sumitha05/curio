import { usePreventRemove } from "expo-router";
import { useRef, useState } from "react";
import { Alert } from "react-native";

/**
 * Asks before a screen closes with something unsaved, however it is closed: its button, back, or pulling a sheet down.
 * Returns a function that lets it close without asking.
 */
export function useAskBeforeClosing(unsaved: boolean, title: string, message: string) {
  const [done, setDone] = useState(false);
  const asking = useRef(false);
  const allow = usePreventRemove(unsaved && !done, ({ repeat }) => {
    if (asking.current) return;
    asking.current = true;
    const answer = (close: boolean) => {
      asking.current = false;
      if (!close) return;
      setDone(true);
      repeat();
    };
    Alert.alert(
      title,
      message,
      [
        { text: "Keep editing", style: "cancel", onPress: () => answer(false) },
        { text: "Close", style: "destructive", onPress: () => answer(true) },
      ],
      { cancelable: true, onDismiss: () => answer(false) },
    );
  });
  return () => {
    setDone(true);
    allow();
  };
}
