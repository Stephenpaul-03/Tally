import { tonalButtonSurface } from "@/theme/surfaceTreatment";
import { TransactionRow } from "@/modules/Management/Transaction/Components/TransactionRow";
import { homeQuickFacts } from "./homeQuickFacts";
import React from "react";
import { View } from "react-native";
import { useTheme } from "react-native-paper";
import { HomeText as Text } from "./HomeText";
import type { Transaction } from "@/utils/Types";
import { useHomeCardShape } from "./HomeCardContext";

export function HomeAttention({
  raw,
  month,
  currency,
  onTransaction,
}: {
  raw: Transaction[];
  month: string;
  currency: string;
  onTransaction: (id: string) => void;
}) {
  const theme = useTheme();
  const { colors: c } = theme;
  const homeCardShape = useHomeCardShape();
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const recent = React.useMemo(
    () => homeQuickFacts(raw, month, currency, today).recent,
    [raw, month, currency, today],
  );
  return (
    <View>
      {recent.length ? (
        <View
          style={{
            ...(homeCardShape("greeting")),
            padding: 8,
            gap: 2,
            backgroundColor: tonalButtonSurface(theme),
            borderTopWidth: 2,
            borderTopColor: c.primaryContainer,
          }}
        >
          <Text
            style={{
              padding: 10,
              fontSize: 18,
              fontWeight: "800",
              ...({}),
              color: c.onSurface,
            }}
          >
            Recent transactions
          </Text>
          {recent.map((row, index) => (
            <View
              key={row.id}
              style={
                undefined
              }
            >
              <TransactionRow
                transaction={row}
                homeReveal
                grouped
                groupPosition={
                  index === recent.length - 1 ? "last" : "middle"
                }
                showDivider={false}
                disableLongPress
                secondaryLabelMode="date"
                onPressTransaction={onTransaction}
              />
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
