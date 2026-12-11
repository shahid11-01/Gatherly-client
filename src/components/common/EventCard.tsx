import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import RemoteImage from "@/src/components/ui/RemoteImage";
import { useLanguage } from "@/src/context/LangaugeContext";
import { fmt } from "@/src/localization";
import { Colors } from "@/src/theme/colors";
import { EventResponse } from "@/src/types/event";
import { formatEventDate } from "@/src/utils/date";
import { eventDisplayImage, eventThumbnail } from "@/src/utils/imageUrl";

type Props = {
    event: EventResponse;
    variant?: "featured" | "list";
    onPress?: () => void;
};

export default function EventCard({ event, variant = "list", onPress }: Props) {
    const { t, locale } = useLanguage();
    //list rows (64 px) use the small thumbnail; the featured card is ~300x180 dp (about 900 px wide on a
    //3x screen), where a 400 px thumbnail would look blurry, so it uses the 1600 px detail image
    const thumbnail = eventThumbnail(event);
    const category = t.categories[event.category] ?? event.category;

    if (variant === "featured") {
        return (
            <TouchableOpacity style={styles.featuredCard} activeOpacity={0.9} onPress={onPress}>
                <RemoteImage uri={eventDisplayImage(event)} style={styles.featuredImage} fallbackStyle={styles.placeholder} />
                <View style={styles.overlay}>
                    <View style={styles.badge}>
                        <Text style={styles.badgeText}>{category}</Text>
                    </View>
                    <Text style={styles.featuredTitle}>{event.title}</Text>
                    <Text style={styles.featuredMeta}>{formatEventDate(event.startDate, locale)}</Text>
                    <Text style={styles.featuredMeta}>
                        {fmt(t.event.going, { count: event.participantCount, max: event.maxParticipants })}
                    </Text>
                </View>
            </TouchableOpacity>
        );
    }

    return (
        <TouchableOpacity style={styles.listCard} activeOpacity={0.9} onPress={onPress}>
            <RemoteImage uri={thumbnail} style={styles.listImage} fallbackStyle={styles.placeholder} />
            <View style={{ flex: 1 }}>
                <Text style={styles.listCategory}>{category}</Text>
                <Text style={styles.listTitle} numberOfLines={1}>{event.title}</Text>
                <Text style={styles.listMeta}>{formatEventDate(event.startDate, locale)}</Text>
            </View>
            <View style={styles.countBox}>
                <Ionicons name="people-outline" size={14} color={Colors.light.textSecondary} />
                <Text style={styles.countText}>{event.participantCount}/{event.maxParticipants}</Text>
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    // Featured (big image with overlay)
    featuredCard: { width: 300, height: 180, borderRadius: 16, overflow: "hidden", marginRight: 14 },
    featuredImage: { width: "100%", height: "100%" },
    overlay: {
        position: "absolute", bottom: 0, left: 0, right: 0, padding: 14,
        backgroundColor: "rgba(0,0,0,0.35)",
    },
    badge: {
        alignSelf: "flex-start", backgroundColor: Colors.light.primary,
        paddingHorizontal: 10, paddingVertical: 3, borderRadius: 8, marginBottom: 6,
    },
    badgeText: { color: Colors.light.white, fontSize: 11, fontWeight: "700" },
    featuredTitle: { color: Colors.light.white, fontSize: 16, fontWeight: "700" },
    featuredMeta: { color: Colors.light.border, fontSize: 12, marginTop: 2 },

    // List row
    listCard: {
        flexDirection: "row", alignItems: "center", backgroundColor: Colors.light.white,
        borderRadius: 14, padding: 10, marginBottom: 12, gap: 12,
        shadowColor: Colors.light.black, shadowOpacity: 0.05, shadowRadius: 6, elevation: 2,
    },
    listImage: { width: 64, height: 64, borderRadius: 10 },
    listCategory: { color: Colors.light.primary, fontSize: 12, fontWeight: "600" },
    listTitle: { fontSize: 15, fontWeight: "700", marginVertical: 2 },
    listMeta: { color: Colors.light.textSecondary, fontSize: 12 },
    countBox: { flexDirection: "row", alignItems: "center", gap: 4 },
    countText: { color: Colors.light.textSecondary, fontSize: 12 },

    placeholder: { backgroundColor: Colors.light.border },
});