import { DesignText as Text } from "@/components/DesignText";
import Constants from "expo-constants";
import React from "react";
import { Keyboard, Linking, Platform, StyleSheet, View, type TextInput as NativeTextInput } from "react-native";
import { Button, TextInput, useTheme } from "react-native-paper";

const supportAddress = "stephenpaul4040@gmail.com";

export function SupportMailForm({ kind }: { kind: "issue" | "feature" }) {
  const { colors } = useTheme();
  const [title, setTitle] = React.useState("");
  const [details, setDetails] = React.useState("");
  const [context, setContext] = React.useState("");
  const [opening, setOpening] = React.useState(false);
  const [composeFailed, setComposeFailed] = React.useState(false);
  const detailsInput = React.useRef<NativeTextInput>(null);
  const issue = kind === "issue";
  const subject = (issue ? "Tally issue: " : "Tally feature request: ") + title.trim();
  const body = [
    (issue ? "What happened" : "What I would like to do") + "\n" + details.trim(),
    context.trim() ? (issue ? "Steps to reproduce" : "How it would help") + "\n" + context.trim() : "",
    issue ? "Tally " + (Constants.expoConfig?.version ?? "") + " · " + Platform.OS + " " + Platform.Version : "",
  ].filter(Boolean).join("\n\n");

  const compose = async () => {
    if (!title.trim() || !details.trim() || opening) return;
    setOpening(true);
    setComposeFailed(false);
    Keyboard.dismiss();
    try {
      await Linking.openURL("mailto:" + supportAddress + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body));
    } catch {
      setComposeFailed(true);
    } finally {
      setOpening(false);
    }
  };

  return (
    <View style={styles.form}>
      <Text style={{ color: colors.onSurfaceVariant, lineHeight: 21 }}>
        {issue ? "Tell me what went wrong so I can reproduce it." : "Tell me what you’d like to do in Tally."}
      </Text>
      <TextInput mode="outlined" label={issue ? "Issue summary" : "Feature name"} value={title} onChangeText={setTitle}
        maxLength={120} returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => detailsInput.current?.focus()}
        outlineStyle={styles.outline} />
      <TextInput ref={detailsInput} mode="outlined" label={issue ? "What happened?" : "What would you like to do?"}
        placeholder={issue ? "Describe what you saw and what you expected." : "Describe the change you’d like."}
        value={details} onChangeText={setDetails} multiline numberOfLines={3} maxLength={1200}
        style={styles.multiline} outlineStyle={styles.outline} />
      <TextInput mode="outlined" label={issue ? "Steps to reproduce (optional)" : "How it would help (optional)"}
        value={context} onChangeText={setContext} multiline numberOfLines={2} maxLength={600}
        style={styles.multiline} outlineStyle={styles.outline} />
      <Button mode="contained" icon="email-outline" disabled={!title.trim() || !details.trim() || opening}
        loading={opening} onPress={compose} contentStyle={{ minHeight: 48 }}>
        Open email draft
      </Button>
      <Text style={[styles.note, { color: colors.onSurfaceVariant }]}>
        {issue ? "The draft includes your Tally version and OS. Review and send it in your email app." : "Review and send the draft in your email app."}
      </Text>
      {composeFailed ? <View style={[styles.fallback, { backgroundColor: colors.errorContainer }]}>
        <Text accessibilityRole="alert" style={{ color: colors.onErrorContainer, fontWeight: "700" }}>Couldn’t open an email app</Text>
        <Text selectable style={{ color: colors.onErrorContainer }}>Send this draft to {supportAddress}.</Text>
        <Text selectable style={{ color: colors.onErrorContainer }}>{subject + "\n\n" + body}</Text>
      </View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 11 },
  outline: { borderRadius: 14 },
  multiline: { minHeight: 75, textAlignVertical: "top" },
  note: { fontSize: 12, lineHeight: 18, textAlign: "center" },
  fallback: { padding: 14, borderRadius: 14, gap: 8 },
});
