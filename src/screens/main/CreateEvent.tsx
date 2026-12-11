import { Ionicons } from "@expo/vector-icons";
import { CommonActions, useNavigation } from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getErrorCode, getErrorMessage, logError } from "@/src/api/errors";
import EventFormFields, { EventFormValues, validateEventForm } from "@/src/components/event/EventFormFields";
import { useLanguage } from "@/src/context/LangaugeContext";
import { StagedImage, useImageStaging } from "@/src/hooks/useImageStaging";
import { fmt, Translation } from "@/src/localization";
import * as eventService from "@/src/services/eventService";
import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";
import { emitDataChanged } from "@/src/utils/dataEvents";
import { toLocalDateTimeString } from "@/src/utils/date";
import { perfLog, perfNow, PERF_LOG } from "@/src/utils/perf";
import { IMAGE_PICKER_OPTIONS, MAX_EVENT_IMAGES as MAX_IMAGES, toUploadSource, withinUploadLimit } from "@/src/utils/upload";

type Phase = "idle" | "uploading" | "saving";

const emptyForm = (): EventFormValues => ({
    title: "",
    description: "",
    category: null,
    startDate: new Date(),
    endDate: new Date(),
    maxParticipants: 1,
});

// Message for photos that failed to upload: the server's reason when every failure has the same one
// (e.g. HEIC -> UNSUPPORTED_IMAGE_FORMAT), otherwise "x of y photos could not be uploaded".
function uploadFailureMessage(failed: StagedImage[], total: number, t: Translation): string {
    const codes = new Set(failed.map((i) => getErrorCode(i.error)));
    const [code] = [...codes];
    if (codes.size === 1 && code) {
        const byCode = (t.errorCodes as Record<string, string | undefined>)[code];
        if (byCode) return byCode;
    }
    return fmt(t.eventForm.imagesFailed, { failed: failed.length, total });
}

export default function CreateEvent() {
    const { t } = useLanguage();
    const navigation = useNavigation();
    const staging = useImageStaging();
    const [values, setValues] = useState<EventFormValues>(emptyForm);
    const [phase, setPhase] = useState<Phase>("idle");
    const [preparing, setPreparing] = useState(false);
    const submitting = phase !== "idle";

    const pickImages = async () => {
        try {
            setPreparing(true);
            const tPick = perfNow();
            const result = await ImagePicker.launchImageLibraryAsync({
                ...IMAGE_PICKER_OPTIONS,
                allowsMultipleSelection: true,
                selectionLimit: MAX_IMAGES,
            });
            perfLog("pick (UI + picker compression)", tPick, result.canceled ? "canceled" : `${result.assets.length} images`);
            if (result.canceled) return;
            //files above the server limit would only fail after a long upload: drop them now
            const { fitting, dropped } = await withinUploadLimit(result.assets.slice(0, MAX_IMAGES).map(toUploadSource));
            if (PERF_LOG) {
                fitting.forEach((a, i) => perfLog("picked asset", tPick,
                    `${result.assets[i]?.width}x${result.assets[i]?.height} size=${a.fileSize} ${a.mimeType}`));
            }
            if (dropped > 0) alert(t.errorCodes.FILE_TOO_LARGE);
            //uploads start right away, while the rest of the form is filled in
            staging.replace(fitting);
        } catch (e) {
            logError("pickImages", e);
        } finally {
            setPreparing(false);
        }
    };

    const handleCreate = async () => {
        if (submitting) return;
        const invalid = validateEventForm(values, t);
        if (invalid || !values.category) {
            alert(invalid);
            return;
        }
        const tTotal = perfNow();
        try {
            setPhase("uploading");
            //photos that failed earlier (or in the background) are sent again
            if (staging.failed > 0) staging.retry();
            const settled = await staging.settle();
            perfLog(`wait for uploads (${settled.length} images)`, tTotal);
            const failed = settled.filter((i) => i.status !== "done" || !i.token);
            if (failed.length > 0) {
                //nothing has been created: the button now offers "Retry upload" for the failed photos only
                alert(uploadFailureMessage(failed, settled.length, t));
                return;
            }

            setPhase("saving");
            const tCreate = perfNow();
            //event + all its photos are saved in one server transaction: either everything or nothing
            const eventId = await eventService.createEvent({
                title: values.title,
                description: values.description,
                category: values.category,
                startDate: toLocalDateTimeString(values.startDate),
                endDate: toLocalDateTimeString(values.endDate),
                maxParticipants: values.maxParticipants,
                imageTokens: settled.map((i) => i.token as string),
            });
            perfLog("create-event request", tCreate);

            //clear the form, refresh every list that shows events, then show the success page.
            //The app stack is reset to [tabs (Home), EventCreated]: the tabs get a fresh state, so neither
            //"back" nor the Create tab can bring this filled-in form back.
            setValues(emptyForm());
            staging.clear();
            emitDataChanged("events");
            perfLog("TOTAL create flow (tap -> navigate)", tTotal);
            const action = CommonActions.reset({
                index: 1,
                routes: [
                    { name: "MainTabs", params: { screen: "Home" } },
                    { name: "EventCreated", params: { eventId } },
                ],
            });
            (navigation.getParent() ?? navigation).dispatch(action);
        } catch (e) {
            logError("createEvent", e);
            if (getErrorCode(e) === "STAGED_IMAGE_NOT_FOUND") {
                //staged photos expired on the server (24 h): upload them again on the next tap
                staging.retry(true);
            }
            alert(getErrorMessage(e, t, t.eventForm.createFailed));
        } finally {
            setPhase("idle");
        }
    };

    const buttonLabel = (() => {
        if (phase === "uploading") return fmt(t.eventForm.uploadingProgress, { done: staging.done, total: staging.total });
        if (phase === "saving") return t.eventForm.savingEvent;
        if (staging.failed > 0) return t.eventForm.retryUpload;
        return t.eventForm.create;
    })();

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <Text style={styles.header} accessibilityRole="header">{t.eventForm.screenTitle}</Text>
            <ScrollView style={styles.container} contentContainerStyle={{ padding: Spacing.lg, paddingTop: 0 }}>
                <TouchableOpacity style={styles.photoBox} onPress={pickImages} disabled={submitting || preparing}>
                    {preparing ? (
                        <>
                            <ActivityIndicator color={Colors.light.primary} />
                            <Text style={styles.photoSub}>{t.eventForm.preparingPhotos}</Text>
                        </>
                    ) : staging.items.length > 0 ? (
                        <ScrollView horizontal>
                            {staging.items.map((img) => (
                                <View key={img.key} style={styles.thumbWrap}>
                                    {/* decode at preview size: a 12 MP photo is ~48 MB as a full bitmap */}
                                    <Image source={{ uri: img.source.uri }} style={styles.thumb} resizeMethod="resize" />
                                    {img.status === "uploading" || img.status === "queued" ? (
                                        <View style={styles.thumbOverlay}>
                                            <ActivityIndicator size="small" color={Colors.light.white} />
                                        </View>
                                    ) : img.status === "failed" ? (
                                        <View style={styles.thumbOverlay}>
                                            <Ionicons name="alert-circle" size={24} color={Colors.light.white} />
                                        </View>
                                    ) : (
                                        <Ionicons name="checkmark-circle" size={18} color={Colors.light.primary} style={styles.thumbBadge} />
                                    )}
                                </View>
                            ))}
                        </ScrollView>
                    ) : (
                        <>
                            <Ionicons name="image-outline" size={32} color={Colors.light.primary} />
                            <Text style={styles.photoTitle}>{t.eventForm.addPhotos}</Text>
                            <Text style={styles.photoSub}>{fmt(t.eventForm.uploadUpTo, { count: MAX_IMAGES })}</Text>
                        </>
                    )}
                </TouchableOpacity>

                <EventFormFields values={values} onChange={(patch) => setValues((v) => ({ ...v, ...patch }))} />

                <TouchableOpacity
                    style={[styles.submit, submitting && styles.submitBusy]}
                    onPress={handleCreate}
                    disabled={submitting || preparing}
                    accessibilityState={{ disabled: submitting || preparing, busy: submitting }}
                >
                    {submitting ? <ActivityIndicator color={Colors.light.white} style={styles.submitSpinner} /> : null}
                    <Text style={styles.submitText}>{buttonLabel}</Text>
                </TouchableOpacity>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background },
    header: { fontSize: 24, fontWeight: "800", paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md },
    photoBox: {
        borderWidth: 1, borderStyle: "dashed", borderColor: Colors.light.disabled,
        borderRadius: 12, padding: Spacing.lg, alignItems: "center", marginBottom: Spacing.lg,
    },
    thumbWrap: { marginRight: 8 },
    thumb: { width: 80, height: 80, borderRadius: 8 },
    thumbOverlay: {
        ...StyleSheet.absoluteFillObject, borderRadius: 8,
        backgroundColor: "rgba(0,0,0,0.35)", alignItems: "center", justifyContent: "center",
    },
    thumbBadge: { position: "absolute", right: 4, bottom: 4, backgroundColor: Colors.light.white, borderRadius: 9 },
    photoTitle: { fontWeight: "700", marginTop: 8 },
    photoSub: { color: Colors.light.muted, fontSize: 12, marginTop: 4 },
    submit: {
        backgroundColor: Colors.light.primary, borderRadius: 12, flexDirection: "row",
        padding: 16, alignItems: "center", justifyContent: "center", marginTop: Spacing.xl,
    },
    submitBusy: { opacity: 0.8 },
    submitSpinner: { marginRight: 8 },
    submitText: { color: Colors.light.white, fontWeight: "700", fontSize: 16 },
});
