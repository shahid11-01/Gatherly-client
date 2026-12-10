import { Ionicons } from "@expo/vector-icons";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { useCallback, useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getErrorMessage, logError } from "@/src/api/errors";
import { emitDataChanged } from "@/src/utils/dataEvents";
import EventFormFields, { EventFormValues, validateEventForm } from "@/src/components/event/EventFormFields";
import ErrorState from "@/src/components/ui/ErrorState";
import Loading from "@/src/components/ui/Loading";
import { useLanguage } from "@/src/context/LangaugeContext";
import * as eventService from "@/src/services/eventService";
import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";
import { AppStackParamList } from "@/src/types/navigation";
import { toLocalDateTimeString } from "@/src/utils/date";

export default function EditEventScreen() {
    const route = useRoute<RouteProp<AppStackParamList, "EditEvent">>();
    const navigation = useNavigation();
    const { t } = useLanguage();
    const { eventId } = route.params;

    const [values, setValues] = useState<EventFormValues | null>(null);
    //raw error; the message is translated at render time
    const [loadError, setLoadError] = useState<unknown>(null);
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
            setLoadError(e);
        }
    }, [eventId]);

    useEffect(() => { load(); }, [load]);

    const handleSave = async () => {
        if (!values || saving) return;
        const invalid = validateEventForm(values, t);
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
            emitDataChanged("events");
            alert(t.eventForm.updated);
            navigation.goBack();
        } catch (e) {
            logError("updateEvent", e);
            alert(getErrorMessage(e, t, t.eventForm.updateFailed));
        } finally {
            setSaving(false);
        }
    };

    if (!values) {
        return (
            <SafeAreaView style={styles.container}>
                {loadError
                    ? <ErrorState message={getErrorMessage(loadError, t, t.event.loadFailed)} onRetry={load} onBack={() => navigation.goBack()} />
                    : <Loading />}
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} accessibilityLabel={t.common.goBack}>
                    <Ionicons name="arrow-back" size={22} color={Colors.light.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle} accessibilityRole="header">{t.eventForm.editTitle}</Text>
                <View style={{ width: 22 }} />
            </View>
            <ScrollView style={styles.container} contentContainerStyle={{ padding: Spacing.lg, paddingTop: 0 }}>
                <EventFormFields values={values} onChange={(patch) => setValues((v) => (v ? { ...v, ...patch } : v))} />

                <TouchableOpacity style={styles.submit} onPress={handleSave} disabled={saving}>
                    <Text style={styles.submitText}>{saving ? t.common.saving : t.eventForm.save}</Text>
                </TouchableOpacity>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background },
    header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: Spacing.lg },
    headerTitle: { fontSize: 18, fontWeight: "800" },
    submit: { backgroundColor: Colors.light.primary, borderRadius: 12, padding: 16, alignItems: "center", marginTop: Spacing.xl },
    submitText: { color: Colors.light.white, fontWeight: "700", fontSize: 16 },
});
