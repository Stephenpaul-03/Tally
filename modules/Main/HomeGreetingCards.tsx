import { useHomeCardShape } from "./HomeCardContext";
import { homeCardTone } from "./homeCardAppearance";
import React from "react";
import { AppState, Pressable, View, useWindowDimensions } from "react-native";
import { useTheme } from "react-native-paper";
import { HomeDateText as Text } from "./HomeText";
import { HomeWelcome } from "./HomeWelcome";
import { useTabletLayout } from "@/hooks/use-tablet-layout";

export function HomeGreetingCards({
  active,
  onChooseMonth,
  showGreeting = true,
  showDate = true,
}: {
  active: boolean;
  showGreeting?: boolean;
  showDate?: boolean;
  onChooseMonth: () => void;
}) {
  const theme = useTheme();
  const tablet = useTabletLayout();
  const homeCardShape = useHomeCardShape();
  const [greetingBackground] = homeCardTone("greeting", theme);
  const [dateBackground, dateForeground] = homeCardTone("date", theme);
  const { width } = useWindowDimensions();
  const [rowWidth, setRowWidth] = React.useState(width - 32);
  const dateWidth = tablet ? Math.min(108, (rowWidth - 10) * 0.3) : (rowWidth - 10) * 0.3;
  const [now, setNow] = React.useState(() => new Date());
  React.useEffect(() => {
    if (!active) return;
    const refresh = () => setNow(new Date());
    refresh();
    const timer = setInterval(refresh, 60000);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [active]);

  return (
    <View
      onLayout={(event) => setRowWidth(event.nativeEvent.layout.width)}
      style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }}
    >
      {showGreeting && <View key="welcome"
        style={{
          flex: 1,
          minWidth: 0,
          minHeight: dateWidth,
          padding: 14,
          ...homeCardShape("greeting"),
          backgroundColor: greetingBackground,
          borderTopWidth: 2,
          borderTopColor: theme.colors.primaryContainer,
          justifyContent: "center",
        }}
      >
        <HomeWelcome active={active} hour={now.getHours()} />
      </View>}
      {showDate && <Pressable key="date"
        onPress={onChooseMonth}
        accessibilityRole="button"
        accessibilityHint="Choose the month shown on Home"
        accessible
        accessibilityLabel={now.toLocaleDateString(undefined, {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })}
        style={{
          width: dateWidth,
          aspectRatio: 1,
          ...homeCardShape("date"),
          backgroundColor: dateBackground,
          alignItems: "center",
          justifyContent: "center",
          padding: 8,
          gap: 1,
        }}
      >
        <Text
          numberOfLines={1}
          style={{
            fontSize: 12,
            fontWeight: "600",
            color: dateForeground,
          }}
        >
          {now.toLocaleDateString(undefined, { weekday: "short" })}
        </Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{
            fontSize: 32,
            fontWeight: "800",
            color: dateForeground,
            lineHeight: 38,
          }}
        >
          {now.getDate()}
        </Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{
            fontSize: 11,
            fontWeight: "600",
            color: dateForeground,
          }}
        >
          {now.toLocaleDateString(undefined, {
            month: "short",
            year: "numeric",
          })}
        </Text>
      </Pressable>}
    </View>
  );
}
