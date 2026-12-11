import { Ionicons } from "@expo/vector-icons";
import { Image, ImageContentFit } from "expo-image";
import { useState } from "react";
import { ActivityIndicator, StyleProp, StyleSheet, View, ViewStyle } from "react-native";

import { Colors } from "@/src/theme/colors";
import { resolveImageUrl } from "@/src/utils/imageUrl";

interface PhotoImageProps {
    //raw value from the backend (absolute or relative)
    uri: string | null | undefined;
    //outer box: give it a fixed size or aspect ratio so the layout does not jump while loading
    style: StyleProp<ViewStyle>;
    contentFit?: ImageContentFit;
    //dark placeholder (full-screen viewer) instead of the light one
    dark?: boolean;
    //stable key (image id) so a recycled view never shows the previous photo
    recyclingKey?: string;
    accessibilityLabel?: string;
}

// One event photo: a placeholder with a spinner while it loads, and its own fallback icon when it fails,
// so one broken file never hides the other photos of the gallery.
export default function PhotoImage({ uri, style, contentFit = "cover", dark = false, recyclingKey, accessibilityLabel }: PhotoImageProps) {
    const resolved = resolveImageUrl(uri);
    //remember *which* URL loaded / failed: a new URL starts over automatically
    const [loadedUri, setLoadedUri] = useState<string | null>(null);
    const [failedUri, setFailedUri] = useState<string | null>(null);
    const failed = !resolved || failedUri === resolved;
    const loading = !failed && loadedUri !== resolved;
    const iconColor = dark ? Colors.light.textSecondary : Colors.light.muted;

    return (
        <View style={[styles.box, dark ? styles.dark : styles.light, style]} accessible={!!accessibilityLabel}
            accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
            {!failed ? (
                <Image
                    source={{ uri: resolved }}
                    style={StyleSheet.absoluteFill}
                    contentFit={contentFit}
                    transition={150}
                    cachePolicy="memory-disk"
                    recyclingKey={recyclingKey ?? resolved}
                    onLoad={() => setLoadedUri(resolved)}
                    onError={(e) => {
                        if (__DEV__) console.log(`[image] failed to load ${resolved}: ${e.error}`);
                        setFailedUri(resolved);
                    }}
                />
            ) : (
                <Ionicons name="image-outline" size={32} color={iconColor} />
            )}
            {loading ? (
                <View style={styles.center} pointerEvents="none">
                    <ActivityIndicator color={dark ? Colors.light.white : Colors.light.primary} />
                </View>
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    box: { overflow: "hidden", alignItems: "center", justifyContent: "center" },
    light: { backgroundColor: Colors.light.border },
    dark: { backgroundColor: Colors.light.black },
    center: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center" },
});
