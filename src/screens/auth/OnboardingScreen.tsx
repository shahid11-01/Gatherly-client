import { useLanguage } from "@/src/context/LangaugeContext";
import { Colors } from "@/src/theme/colors";
import { AuthStackParamList } from "@/src/types/navigation";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useRef, useState } from "react";
import { Dimensions, FlatList, Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const { width } = Dimensions.get("window");

type SlideKey = "slide1" | "slide2" | "slide3";
type Slide = { key: SlideKey; icon: string; image: number };

const SLIDES: Slide[] = [
    { key: "slide1", icon: "🗺️", image: require("@/src/assets/meeting.jpg") },
    { key: "slide2", icon: "🤝", image: require("@/src/assets/camping.png") },
    { key: "slide3", icon: "🎉", image: require("@/src/assets/camping.png") },
];

export default function OnboardingScreen() {
    const navigation = useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
    const { t } = useLanguage();
    const listRef = useRef<FlatList<Slide>>(null);
    const [index, setIndex] = useState(0);

    const finish = () => navigation.navigate("Language");

    const next = () => {
        if (index < SLIDES.length - 1) {
            listRef.current?.scrollToIndex({ index: index + 1 });
        } else {
            finish();
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
            <TouchableOpacity style={styles.skip} onPress={finish}>
                <Text style={styles.skipText}>{t.onboarding.skip}</Text>
            </TouchableOpacity>

            <FlatList
                ref={listRef}
                data={SLIDES}
                keyExtractor={(s) => s.key}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
                renderItem={({ item }) => (
                    <View style={{ width }}>
                        {item.image
                            ? <Image source={item.image} style={styles.image} />
                            : <View style={[styles.image, styles.imagePlaceholder]}><Text style={{ fontSize: 64 }}>{item.icon}</Text></View>}
                        <View style={styles.textArea}>
                            <View style={styles.iconCircle}><Text style={{ fontSize: 26 }}>{item.icon}</Text></View>
                            <Text style={styles.title}>{t.onboarding[`${item.key}Title`]}</Text>
                            <Text style={styles.desc}>{t.onboarding[`${item.key}Desc`]}</Text>
                        </View>
                    </View>
                )}
            />

            <View style={styles.dots}>
                {SLIDES.map((_, i) => (
                    <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
                ))}
            </View>

            <TouchableOpacity style={styles.nextBtn} onPress={next}>
                <Text style={styles.nextText}>{index === SLIDES.length - 1 ? t.onboarding.getStarted : t.onboarding.next}</Text>
            </TouchableOpacity>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.white },
    skip: { position: "absolute", top: 50, right: 20, zIndex: 10, backgroundColor: "rgba(0,0,0,0.4)", paddingHorizontal: 16, paddingVertical: 8, borderRadius: 18 },
    skipText: { color: Colors.light.white, fontWeight: "600" },
    image: { width: "100%", height: 420 },
    imagePlaceholder: { backgroundColor: Colors.light.primarySoft, alignItems: "center", justifyContent: "center" },
    textArea: { padding: 28, alignItems: "center" },
    iconCircle: { width: 60, height: 60, borderRadius: 30, backgroundColor: Colors.light.primarySoft, alignItems: "center", justifyContent: "center", marginBottom: 18 },
    title: { fontSize: 24, fontWeight: "800", color: Colors.light.text, textAlign: "center", marginBottom: 12 },
    desc: { fontSize: 15, color: Colors.light.textSecondary, textAlign: "center", lineHeight: 22 },
    dots: { flexDirection: "row", justifyContent: "center", gap: 8, marginVertical: 16 },
    dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.light.disabled },
    dotActive: { width: 22, backgroundColor: Colors.light.accent },
    nextBtn: { backgroundColor: Colors.light.accent, margin: 24, borderRadius: 16, padding: 18, alignItems: "center" },
    nextText: { color: Colors.light.white, fontWeight: "800", fontSize: 16 },
});