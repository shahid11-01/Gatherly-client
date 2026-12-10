import { useLanguage } from "@/src/context/LangaugeContext";
import { Colors } from "@/src/theme/colors";
import { EventCategory } from "@/src/types/event";
import { AuthStackParamList } from "@/src/types/navigation";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

const CHIPS: { emoji: string; category: EventCategory }[] = [
    { emoji: "🎵", category: "MUSIC" },
    { emoji: "🖥", category: "TECH" },
    { emoji: "🌿", category: "OUTDOOR" },
    { emoji: "🎨", category: "ARTS" },
    { emoji: "🍕", category: "FOOD_AND_DRINK" },
];

export default function SplashScreen() {
    const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
    const { t } = useLanguage();

    return (
        <View style={styles.container}>
            <View style={styles.logoBox}>
                <Text style={{ fontSize: 44 }}>🎉</Text>
            </View>
            <Text style={styles.title}>Gatherly</Text>
            <Text style={styles.tagline}>{t.splash.tagline}</Text>

            <View style={styles.chips}>
                {CHIPS.map((c) => (
                    <View key={c.category} style={styles.chip}>
                        <Text style={styles.chipText}>{c.emoji} {t.categories[c.category]}</Text>
                    </View>
                ))}
            </View>

            <TouchableOpacity style={styles.btn} onPress={() => navigation.navigate("Onboarding")}>
                <Text style={styles.btnText}>{t.splash.getStarted}</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.accent, alignItems: "center", justifyContent: "center", padding: 28 },
    logoBox: { width: 96, height: 96, borderRadius: 24, backgroundColor: Colors.light.white, alignItems: "center", justifyContent: "center", marginBottom: 24 },
    title: { fontSize: 46, fontWeight: "800", color: Colors.light.white },
    tagline: { fontSize: 16, color: Colors.light.primaryTint, marginTop: 8, marginBottom: 28 },
    chips: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 10, marginBottom: 60 },
    chip: { backgroundColor: "rgba(255,255,255,0.18)", paddingHorizontal: 16, paddingVertical: 9, borderRadius: 20 },
    chipText: { color: Colors.light.white, fontWeight: "600" },
    btn: { backgroundColor: Colors.light.white, paddingVertical: 18, paddingHorizontal: 60, borderRadius: 16 },
    btnText: { color: Colors.light.accentDark, fontWeight: "800", fontSize: 16 },
});