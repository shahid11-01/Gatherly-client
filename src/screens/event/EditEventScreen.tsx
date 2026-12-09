import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getErrorMessage, logError } from "@/src/api/errors";
import EventFormFields, { EventFormValues, validateEventForm } from "@/src/components/event/EventFormFields";
import ErrorState from "@/src/components/ui/ErrorState";
import Loading from "@/src/components/ui/Loading";
import * as eventService from "@/src/services/eventService";
import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";
import { AppStackParamList } from "@/src/types/navigation";
import { toLocalDateTimeString } from "@/src/utils/date";

export default function EditEventScreen() {
    const route = useRoute<RouteProp<AppStackParamList, "EditEvent">>();
    const navigation = useNavigation();
    const { eventId } = route.params;

    const [values, setValues] = useState<EventFormValues | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);

    const load = useCallback(async () => {
        try {
            setLoadError(null);
            setValues(null);
            const ev = await eventService.getEvent(eventId);
            setValues({
                title: ev.title,
                description: ev.description,
                category: ev.category,
                startDate: new Date(ev.startDate),
                endDate: new Date(ev.endDate),
                maxParticipants: ev.maxParticipants,
            });
        } catch (e) {
            logError("getEvent", e);
            setLoadError(getErrorMessage(e, "Could not load this event."));
        }
    }, [eventId]);

    useEffect(() => { load(); }, [load]);

    const handleSave = async () => {
        if (!values || saving) return;
        const invalid = validateEventForm(values);
        if (invalid || !values.category) {
            alert(invalid);
            return;
        }
        try {
            setSaving(true);
            await eventService.updateEvent(
                {
                    title: values.title,
                    description: values.description,
                    category: values.category,
                    startDate: toLocalDateTimeString(values.startDate),
                    endDate: toLocalDateTimeString(values.endDate),
                    maxParticipants: values.maxParticipants,
                },
                eventId,
            );
            alert("이벤트 정보가 수정되었습니다");
            navigation.goBack();
        } catch (e) {
            logError("updateEvent", e);
            alert(getErrorMessage(e, "수정 실패"));
        } finally {
            setSaving(false);
        }
    };

    if (!values) {
        return (
            <SafeAreaView style={styles.container}>
                {loadError
                    ? <ErrorState message={loadError} onRetry={load} onBack={() => navigation.goBack()} />
                    : <Loading />}
            </SafeAreaView>
        );
    }

    return (
        <ScrollView style={styles.container} contentContainerStyle={{ padding: Spacing.lg }}>
            <EventFormFields values={values} onChange={(patch) => setValues((v) => (v ? { ...v, ...patch } : v))} />

            <TouchableOpacity style={styles.submit} onPress={handleSave} disabled={saving}>
                <Text style={styles.submitText}>{saving ? "Saving..." : "✓ Save Changes"}</Text>
            </TouchableOpacity>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background },
    submit: { backgroundColor: Colors.light.primary, borderRadius: 12, padding: 16, alignItems: "center", marginTop: Spacing.xl },
    submitText: { color: Colors.light.white, fontWeight: "700", fontSize: 16 },
});
