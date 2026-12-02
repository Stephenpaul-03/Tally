import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import React from "react";
import { Image, StyleSheet, View } from "react-native";

export type InformationArtworkKind = "app" | "developer" | "privacy" | "licenses" | "issue" | "feature" | "support";

export function InformationArtwork({ kind, ink, surface, tint }: {
  kind: InformationArtworkKind;
  ink: string;
  surface: string;
  tint: string;
}) {
  const line = { backgroundColor: ink, borderRadius: 2, opacity: 0.32, height: 3 };
  const paper = { backgroundColor: surface, borderColor: ink, borderWidth: 1.25 };
  let illustration: React.ReactNode;

  switch (kind) {
    case "issue":
      illustration = <>
        <View style={[styles.absolute, paper, { width: 96, height: 70, top: 18, left: 39, borderRadius: 12, padding: 11, gap: 6, transform: [{ rotate: "-8deg" }] }]}>
          <View style={[line, { width: 38 }]} /><View style={[line, { width: 58 }]} /><View style={[line, { width: 44 }]} />
        </View>
        <View style={[styles.absolute, { width: 59, height: 57, left: 112, top: 53, transform: [{ rotate: "-11deg" }] }]}>
          <View style={[styles.center, paper, { width: 48, height: 48, borderRadius: 24, zIndex: 1 }]}>
            <Icon name="bug-outline" size={25} color={ink} />
          </View>
          <View style={[styles.absolute, { width: 8, height: 22, borderRadius: 4, top: 36, left: 41, transform: [{ rotate: "-42deg" }], backgroundColor: ink }]} />
        </View>
      </>;
      break;
    case "feature":
      illustration = <>
        <View style={[styles.absolute, { width: 72, height: 72, top: 15, left: 64, borderRadius: 36, backgroundColor: surface }]} />
        <Icon name="lightbulb-on-outline" size={71} color={ink} style={[styles.absolute, { top: 17, left: 65 }]} />
        <Icon name="star-four-points" size={25} color={ink} style={[styles.absolute, { left: 29, top: 49 }]} />
        <Icon name="star-four-points-outline" size={30} color={ink} style={[styles.absolute, { right: 28, top: 8 }]} />
        <Icon name="star-four-points" size={13} color={ink} style={[styles.absolute, { right: 25, bottom: 21 }]} />
      </>;
      break;
    case "support":
      illustration = <>
        <Icon name="heart" size={25} color={ink} style={[styles.absolute, { top: 10, left: 56, opacity: 0.65, transform: [{ rotate: "-20deg" }] }]} />
        <Icon name="heart" size={35} color={ink} style={[styles.absolute, { top: 1, right: 53, transform: [{ rotate: "16deg" }] }]} />
        <View style={[styles.absolute, { left: 40, right: 40, height: 22, bottom: 11, borderRadius: 11, backgroundColor: surface }]} />
        <Icon name="hand-heart-outline" size={72} color={ink} style={[styles.absolute, { bottom: 8, left: 64 }]} />
      </>;
      break;
    case "privacy":
      illustration = <>
        <Icon name="fingerprint" size={80} color={ink} style={[styles.absolute, { left: 27, top: 10, opacity: 0.35 }]} />
        <View style={[styles.absolute, paper, styles.center, { width: 69, height: 82, top: 11, right: 39, borderRadius: 30, borderBottomLeftRadius: 38, borderBottomRightRadius: 38 }]}>
          <Icon name="shield-lock-outline" size={48} color={ink} />
        </View>
      </>;
      break;
    case "licenses":
      illustration = <>
        <View style={[styles.absolute, paper, { left: 47, top: 17, width: 63, height: 69, borderRadius: 8, transform: [{ rotate: "-14deg" }] }]} />
        <View style={[styles.absolute, paper, { left: 74, top: 10, width: 64, height: 83, borderRadius: 8, padding: 11, gap: 6, transform: [{ rotate: "7deg" }] }]}>
          <Icon name="code-tags" size={25} color={ink} />
          <View style={[line, { width: 33 }]} /><View style={[line, { width: 23 }]} />
        </View>
        <Icon name="source-branch" size={36} color={ink} style={[styles.absolute, { top: 49, right: 23 }]} />
      </>;
      break;
    case "developer":
      illustration = <>
        <View style={[styles.absolute, styles.center, { width: 102, height: 63, left: 39, top: 13, borderWidth: 5, borderColor: ink, backgroundColor: surface, borderRadius: 9 }]}>
          <Icon name="console" size={45} color={ink} />
        </View>
        <View style={[styles.absolute, { width: 124, height: 8, left: 28, top: 76, borderBottomLeftRadius: 9, borderBottomRightRadius: 9, backgroundColor: ink }]} />
        <Icon name="coffee-outline" size={33} color={ink} style={[styles.absolute, { right: 14, bottom: 13 }]} />
      </>;
      break;
    case "app":
      illustration = <>
        <View style={[styles.absolute, paper, { width: 75, height: 51, left: 34, top: 35, borderRadius: 9, padding: 10, gap: 6, transform: [{ rotate: "-10deg" }] }]}>
          <View style={[line, { width: 37 }]} /><View style={[line, { width: 49 }]} /><View style={[line, { width: 31 }]} />
        </View>
        <View style={[styles.absolute, styles.center, { width: 57, height: 91, left: 76, top: 5, borderRadius: 14, borderWidth: 3, borderColor: ink, backgroundColor: surface }]}>
          <Image source={require("@/assets/images/icon.png")} style={{ width: 33, height: 33, borderRadius: 8 }} />
          <View style={{ width: 14, height: 3, borderRadius: 2, position: "absolute", bottom: 6, backgroundColor: ink }} />
        </View>
        <View style={[styles.absolute, styles.center, paper, { width: 40, height: 38, right: 22, top: 26, borderRadius: 10, transform: [{ rotate: "10deg" }], backgroundColor: tint }]}>
          <Icon name="chart-bar" size={25} color={ink} />
        </View>
      </>;
      break;
  }

  return <View style={styles.art} accessible={false} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    {illustration}
  </View>;
}

const styles = StyleSheet.create({
  art: { width: 200, height: 105, alignSelf: "center" },
  absolute: { position: "absolute" },
  center: { alignItems: "center", justifyContent: "center" },
});
