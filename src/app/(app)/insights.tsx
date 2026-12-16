import { Text } from "react-native";
import CrudScreen from "../../components/CrudScreen";
import { colors } from "../../lib/theme";

export default function Insights() {
  return (
    <CrudScreen
      table="ai_insights"
      orderBy={{ column: "created_at" }}
      searchKeys={["title", "summary", "kind"]}
      defaults={{ kind: "tip" }}
      fields={[
        {
          key: "kind",
          label: "Kind",
          type: "text",
          required: true,
          placeholder: "tip, warning, forecast…",
        },
        { key: "title", label: "Title", type: "text", required: true },
        { key: "summary", label: "Summary", type: "multiline", required: true },
      ]}
      renderTitle={(r) => r.title}
      renderSub={(r) =>
        `${r.kind}${r.model ? " · " + r.model : ""} · ${String(r.created_at).slice(0, 10)}`
      }
      renderExtra={(r) => (
        <Text style={{ color: colors.text, marginTop: 8, lineHeight: 20 }}>
          {r.summary}
        </Text>
      )}
    />
  );
}
