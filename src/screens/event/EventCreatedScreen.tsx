import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useLanguage } from "@/src/context/LangaugeContext";
import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";
import { AppStackParamList, MainTabParamList } from "@/src/types/navigation";

// Shown after an event was created. Both buttons reset the stack to the tabs (with a fresh tab state),
// so neither "back" nor the Create tab's old state can bring the filled-in form back.
export default function EventCreatedScreen() {
    const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
    const { t } = useLanguage();

    const goTo = (screen: keyof MainTabParamList) =>
        navigation.reset({ index: 0, routes: [{ name: "MainTabs", params: { screen } }] });

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.body}>
                <View style={styles.iconCircle}>
                    <Ionicons name="checkmark" size={48} color={Colors.light.white} />
                </View>
                <Text style={styles.title} accessibilityRole="header">{t.eventCreated.title}</Text>
                <Text style={styles.message}>{t.eventCreated.message}</Text>
            </View>

            <View style={styles.actions}>
                <TouchableOpacity style={[styles.btn, styles.primary]} onPress={() => goTo("MyEvents")}
                    accessibilityRole="button">
                    <Text style={styles.primaryText}>{t.eventCreated.myEvents}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.btn, styles.secondary]} onPress={() => goTo("Home")}
                    accessibilityRole="button">
                    <Text style={styles.secondaryText}>{t.eventCreated.home}</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background, padding: Spacing.lg },
    body: { flex: 1, alignItems: "center", justifyContent: "center", gap: Spacing.md },
    iconCircle: {
        width: 96, height: 96, borderRadius: 48, backgroundColor: Colors.light.success,
        justifyContent: "center", alignItems: "center", marginBottom: Spacing.md,
    },
    title: { fontSize: 24, fontWeight: "800", color: Colors.light.text, textAlign: "center" },
    message: { fontSize: 16, color: Colors.light.textSecondary, textAlign: "center" },
    actions: { gap: 12, marginBottom: Spacing.lg },
    btn: { borderRadius: 12, padding: 16, alignItems: "center", minHeight: 52, justifyContent: "center" },
    primary: { backgroundColor: Colors.light.primary },
    primaryText: { color: Colors.light.white, fontWeight: "700", fontSize: 16 },
    secondary: { backgroundColor: Colors.light.white, borderWidth: 1, borderColor: Colors.light.primary },
    secondaryText: { color: Colors.light.primary, fontWeight: "700", fontSize: 16 },
});
