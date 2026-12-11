import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import PhotoGallery from "@/src/components/event/PhotoGallery";
import { useLanguage } from "@/src/context/LangaugeContext";
import { fmt } from "@/src/localization";
import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";
import { EventResponse } from "@/src/types/event";
import { formatDateTime } from "@/src/utils/date";
import { eventPhotos } from "@/src/utils/imageUrl";

interface EventDetailsViewProps {
    event: EventResponse;
    isHost?: boolean;
    //pinned below the scroll area (e.g. the join button)
    footer?: ReactNode;
}

//shared body of EventDetailScreen and HostedEventScreen
export default function EventDetailsView({ event, isHost = false, footer }: EventDetailsViewProps) {
    const navigation = useNavigation();
    const { t, locale } = useLanguage();

    const filled = event.participantCount ?? 0;
    const max = event.maxParticipants;
    const pct = max ? Math.min(100, (filled / max) * 100) : 0;
    const left = Math.max(0, max - filled);
    //every photo, in order (1600 px display size, falling back to the original for older photos)
    const photos = eventPhotos(event);

    return (
        <View style={styles.container}>
            <ScrollView>
                <View>
                    {/* keyed by event: opening another event starts again at its first photo */}
                    <PhotoGallery key={event.eventId} photos={photos} />
                    <TouchableOpacity style={styles.back} onPress={() => navigation.goBack()}>
                        <Ionicons name="arrow-back" size={22} color={Colors.light.white} />
                    </TouchableOpacity>
                </View>

                <View style={{ padding: Spacing.lg }}>
                    <Text style={styles.category}>{t.categories[event.category] ?? event.category}</Text>
                    <Text style={styles.title}>{event.title}</Text>

                    <Text style={styles.hostLabel}>{t.event.hostedBy}</Text>
                    <Text style={styles.hostName}>{event.hostName}{isHost ? t.event.you : ""}</Text>

                    <View style={styles.infoRow}>
                        <View style={styles.infoBox}>
                            <Text style={styles.infoLabel}>{t.event.startDate}</Text>
                            <Text style={styles.infoValue}>{formatDateTime(event.startDate, locale)}</Text>
                            <Text style={styles.infoLabel}>{t.event.endDate}</Text>
                            <Text style={styles.infoValue}>{formatDateTime(event.endDate, locale)}</Text>
                        </View>
                    </View>

                    <Text style={styles.description}>{event.description}</Text>

                    <View style={styles.participantsBox}>
                        <Text style={styles.infoLabel}>{t.event.participants}</Text>
                        <Text style={styles.spots}>{fmt(t.event.spotsFilled, { filled, max })}</Text>
                        <View style={styles.progressTrack}>
                            <View style={[styles.progressFill, { width: `${pct}%` }]} />
                        </View>
                        <Text style={styles.left}>{fmt(t.event.spotsLeft, { count: left })}</Text>
                    </View>
                </View>
            </ScrollView>
            {footer}
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background },
    back: { position: "absolute", top: 40, left: 16, backgroundColor: "rgba(0,0,0,0.4)", borderRadius: 20, padding: 8 },
    category: { color: Colors.light.primary, fontWeight: "700" },
    title: { fontSize: 24, fontWeight: "800", marginVertical: 6 },
    hostLabel: { color: Colors.light.muted, fontSize: 11, marginTop: 12 },
    hostName: { fontSize: 16, fontWeight: "700" },
    infoRow: { flexDirection: "row", marginTop: 16, gap: 12 },
    infoBox: { flex: 1, backgroundColor: Colors.light.background, borderRadius: 12, padding: 12 },
    infoLabel: { color: Colors.light.label, fontSize: 14 },
    infoValue: { fontWeight: "700", marginTop: 4 },
    description: { color: Colors.light.textBody, marginTop: 16, lineHeight: 20 },
    participantsBox: { backgroundColor: Colors.light.background, borderRadius: 12, padding: 14, marginTop: 16 },
    spots: { fontWeight: "700", marginTop: 4 },
    progressTrack: { height: 8, backgroundColor: Colors.light.border, borderRadius: 4, marginTop: 8, overflow: "hidden" },
    progressFill: { height: "100%", backgroundColor: Colors.light.primary },
    left: { color: Colors.light.primary, fontSize: 12, marginTop: 6, textAlign: "right" },
});
