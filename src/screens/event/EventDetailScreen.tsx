import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getErrorMessage, logError } from "@/src/api/errors";
import EventDetailsView from "@/src/components/event/EventDetailsView";
import ErrorState from "@/src/components/ui/ErrorState";
import Loading from "@/src/components/ui/Loading";
import { useEvent } from "@/src/hooks/useEvent";
import * as participantService from "@/src/services/participantService";
import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";
import { AppStackParamList } from "@/src/types/navigation";

export default function EventDetailScreen() {
    const navigation = useNavigation();
    const route = useRoute<RouteProp<AppStackParamList, "EventDetail">>();
    const { eventId } = route.params;
    const { event, loading, error, reload } = useEvent(eventId);
    const [justRequested, setJustRequested] = useState(false);
    const [joining, setJoining] = useState(false);
    const status = justRequested ? "PENDING" : event?.myStatus;

    const handleJoin = async () => {
        if (joining) return;
        try {
            setJoining(true);
            await participantService.joinRequest(eventId);
            setJustRequested(true);
            alert("참가 요청을 보냈습니다");
        } catch (e) {
            logError("joinRequest", e);
            alert(getErrorMessage(e, "참가 요청에 실패했습니다"));
        } finally {
            setJoining(false);
        }
    };

    if (!event) {
        return (
            <SafeAreaView style={styles.screen}>
                {loading ? <Loading /> : <ErrorState message={error ?? "Event not found."} onRetry={reload} onBack={() => navigation.goBack()} />}
            </SafeAreaView>
        );
    }

    const footer = status === "APPROVED" ? (
        <View style={[styles.joinBtn, styles.joinedBtn]}>
            <Text style={styles.joinText}>✓ Joined</Text>
        </View>
    ) : status === "PENDING" ? (
        <View style={[styles.joinBtn, styles.pendingBtn]}>
            <Text style={styles.pendingText}>Requested</Text>
        </View>
    ) : (
        <TouchableOpacity style={styles.joinBtn} onPress={handleJoin} disabled={joining}>
            <Text style={styles.joinText}>Request to Join</Text>
        </TouchableOpacity>
    );

    return <EventDetailsView event={event} footer={footer} />;
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: Colors.light.background },
    joinBtn: { backgroundColor: Colors.light.primary, margin: Spacing.lg, borderRadius: 14, padding: 16, alignItems: "center" },
    joinText: { color: Colors.light.white, fontWeight: "700", fontSize: 16 },
    joinedBtn: { backgroundColor: Colors.light.success },
    pendingBtn: { backgroundColor: Colors.light.border },
    pendingText: { color: Colors.light.textSecondary, fontWeight: "700", fontSize: 16 },
});
