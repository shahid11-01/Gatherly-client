import { Ionicons } from "@expo/vector-icons";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getErrorMessage, logError } from "@/src/api/errors";
import { emitDataChanged } from "@/src/utils/dataEvents";
import EventFormFields, { EventFormValues, validateEventForm } from "@/src/components/event/EventFormFields";
import PhotoImage from "@/src/components/event/PhotoImage";
import PhotoViewer from "@/src/components/event/PhotoViewer";
import ErrorState from "@/src/components/ui/ErrorState";
import Loading from "@/src/components/ui/Loading";
import { useLanguage } from "@/src/context/LangaugeContext";
import { fmt } from "@/src/localization";
import * as eventService from "@/src/services/eventService";
import * as imageService from "@/src/services/imageService";
import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";
import { AppStackParamList } from "@/src/types/navigation";
import { toLocalDateTimeString } from "@/src/utils/date";
import { EventPhoto, eventPhotos } from "@/src/utils/imageUrl";
import { IMAGE_PICKER_OPTIONS, MAX_EVENT_IMAGES, toUploadSource, withinUploadLimit } from "@/src/utils/upload";

export default function EditEventScreen() {
    const route = useRoute<RouteProp<AppStackParamList, "EditEvent">>();
    const navigation = useNavigation();
    const { t } = useLanguage();
    const { eventId } = route.params;

    const [values, setValues] = useState<EventFormValues | null>(null);
    //raw error; the message is translated at render time
    const [loadError, setLoadError] = useState<unknown>(null);
    const [saving, setSaving] = useState(false);
    //current photos of the event (kept apart from the form so adding photos never resets unsaved edits)
    const [photos, setPhotos] = useState<EventPhoto[]>([]);
    const [adding, setAdding] = useState<{ done: number; total: number } | null>(null);
    const [viewerIndex, setViewerIndex] = useState<number | null>(null);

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
            setPhotos(eventPhotos(ev));
        } catch (e) {
            logError("getEvent", e);
            setLoadError(e);
        }
    }, [eventId]);

    useEffect(() => { load(); }, [load]);

    // Photos are added right away (POST /event/{eventId}/images), independent of "Save Changes".
    const addPhotos = async () => {
        if (adding) return;
        const remaining = MAX_EVENT_IMAGES - photos.length;
        if (remaining <= 0) {
            alert(fmt(t.eventForm.photosFull, { max: MAX_EVENT_IMAGES }));
            return;
        }
        let sources;
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                ...IMAGE_PICKER_OPTIONS,
                allowsMultipleSelection: true,
                selectionLimit: remaining,
            });
            if (result.canceled) return;
            const { fitting, dropped } = await withinUploadLimit(result.assets.slice(0, remaining).map(toUploadSource));
            if (dropped > 0) alert(t.errorCodes.FILE_TOO_LARGE);
            sources = fitting;
        } catch (e) {
            logError("pickImages", e);
            return;
        }
        if (sources.length === 0) return;

        let failed = 0;
        let lastError: unknown = null;
        setAdding({ done: 0, total: sources.length });
        //one at a time, in the order picked, so the photos keep that order on the server
        for (const [i, source] of sources.entries()) {
            try {
                await imageService.addEventImage(eventId, source);
            } catch (e) {
                logError("addEventImage", e);
                failed += 1;
                lastError = e;
            }
            setAdding({ done: i + 1, total: sources.length });
        }
        try {
            //show the server's list (order, display/thumbnail URLs), without touching unsaved form edits
            setPhotos(eventPhotos(await eventService.getEvent(eventId)));
        } catch (e) {
            logError("getEvent", e);
        }
        setAdding(null);
        //detail screens and event lists show the new photos too
        emitDataChanged("events");
        if (failed > 0) {
            const summary = fmt(t.eventForm.photosAddFailed, { failed, total: sources.length });
            alert(failed === sources.length ? getErrorMessage(lastError, t, summary) : summary);
        }
    };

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
                <Text style={styles.label}>{fmt(t.eventForm.photos, { count: photos.length, max: MAX_EVENT_IMAGES })}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photoRow}>
                    {photos.map((photo, i) => (
                        <TouchableOpacity key={photo.key} onPress={() => setViewerIndex(i)} accessibilityRole="imagebutton"
                            accessibilityLabel={fmt(t.event.photoOf, { index: i + 1, total: photos.length })}>
                            <PhotoImage uri={photo.thumbnail} style={styles.thumb} recyclingKey={photo.key} />
                        </TouchableOpacity>
                    ))}
                    {adding ? (
                        <View style={[styles.thumb, styles.addTile]}>
                            <ActivityIndicator color={Colors.light.primary} />
                        </View>
                    ) : photos.length < MAX_EVENT_IMAGES ? (
                        <TouchableOpacity style={[styles.thumb, styles.addTile]} onPress={addPhotos} disabled={saving}
                            accessibilityRole="button" accessibilityLabel={t.eventForm.addMorePhotos}>
                            <Ionicons name="add" size={26} color={Colors.light.primary} />
                            <Text style={styles.addText} numberOfLines={1}>{t.eventForm.addMorePhotos}</Text>
                        </TouchableOpacity>
                    ) : null}
                </ScrollView>
                {adding ? <Text style={styles.addingText}>{fmt(t.eventForm.addingPhotos, adding)}</Text> : null}

                <EventFormFields values={values} onChange={(patch) => setValues((v) => (v ? { ...v, ...patch } : v))} />

                <TouchableOpacity style={styles.submit} onPress={handleSave} disabled={saving}>
                    <Text style={styles.submitText}>{saving ? t.common.saving : t.eventForm.save}</Text>
                </TouchableOpacity>
            </ScrollView>
            {viewerIndex !== null ? (
                <PhotoViewer photos={photos} initialIndex={viewerIndex} onClose={() => setViewerIndex(null)} />
            ) : null}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background },
    header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: Spacing.lg },
    headerTitle: { fontSize: 18, fontWeight: "800" },
    submit: { backgroundColor: Colors.light.primary, borderRadius: 12, padding: 16, alignItems: "center", marginTop: Spacing.xl },
    submitText: { color: Colors.light.white, fontWeight: "700", fontSize: 16 },
    label: { fontWeight: "700", marginBottom: 6 },
    photoRow: { gap: 8, paddingBottom: 4 },
    thumb: { width: 80, height: 80, borderRadius: 8 },
    addTile: {
        borderWidth: 1, borderStyle: "dashed", borderColor: Colors.light.disabled,
        backgroundColor: Colors.light.surface, alignItems: "center", justifyContent: "center",
    },
    addText: { color: Colors.light.primary, fontSize: 11, fontWeight: "600", marginTop: 2, paddingHorizontal: 4 },
    addingText: { color: Colors.light.muted, fontSize: 12, marginTop: 4 },
});
