import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import RemoteImage from "@/src/components/ui/RemoteImage";
import { Colors } from "@/src/theme/colors";

//round user photo with a person icon fallback
export default function Avatar({ uri, size = 44 }: { uri: string | null | undefined; size?: number }) {
    const box = { width: size, height: size, borderRadius: size / 2 };
    return (
        <View style={[styles.wrap, box]}>
            <RemoteImage
                uri={uri}
                style={box}
                fallbackStyle={styles.fallback}
                fallback={<Ionicons name="person" size={size * 0.45} color={Colors.light.muted} />}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: { backgroundColor: Colors.light.surfaceMuted, overflow: "hidden" },
    fallback: { justifyContent: "center", alignItems: "center" },
});
