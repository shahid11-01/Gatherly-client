import { Ionicons } from "@expo/vector-icons";
import { CommonActions, useNavigation } from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getErrorMessage, logError } from "@/src/api/errors";
import EventFormFields, { EventFormValues, validateEventForm } from "@/src/components/event/EventFormFields";
import { useLanguage } from "@/src/context/LangaugeContext";
import { fmt } from "@/src/localization";
import * as eventService from "@/src/services/eventService";
import * as imageService from "@/src/services/imageService";
import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";
import { emitDataChanged } from "@/src/utils/dataEvents";
import { toLocalDateTimeString } from "@/src/utils/date";
import { UploadSource } from "@/src/utils/upload";

const MAX_IMAGES = 5;

const emptyForm = (): EventFormValues => ({
    title: "",
    description: "",
    category: null,
    startDate: new Date(),
    endDate: new Date(),
    maxParticipants: 1,
});

export default function CreateEvent() {
    const { t } = useLanguage();
    const navigation = useNavigation();
    const [images, setImages] = useState<UploadSource[]>([]);
    const [values, setValues] = useState<EventFormValues>(emptyForm);
    const [submitting, setSubmitting] = useState(false);

    const pickImages = async () => {
        try {
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ["images"],
                allowsMultipleSelection: true,
                selectionLimit: MAX_IMAGES,
                quality: 0.8,
            });
            if (!result.canceled) {
                setImages(
                    result.assets
                        .slice(0, MAX_IMAGES)
                        .map((a) => ({ uri: a.uri, mimeType: a.mimeType, fileName: a.fileName })),
                );
            }
        } catch (e) {
            logError("pickImages", e);
        }
    };

    const handleCreate = async () => {
        const invalid = validateEventForm(values, t);
        if (invalid || !values.category) {
            alert(invalid);
            return;
        }
        try {
            setSubmitting(true);
            const eventId = await eventService.createEvent({
                title: values.title,
                description: values.description,
                category: values.category,
                startDate: toLocalDateTimeString(values.startDate),
                endDate: toLocalDateTimeString(values.endDate),
                maxParticipants: values.maxParticipants,
            });
            if (images.length > 0) {
                try {
                    await imageService.uploadEventImages(eventId, images);
                } catch (imgErr) {
                    //roll back so no event is left without its photos
                    await eventService.deleteEvent(eventId).catch((e) => logError("rollback deleteEvent", e));
                    throw imgErr;
                }
            }
            //clear the form, refresh every list that shows events, then show the success page.
            //The app stack is reset to [tabs (Home), EventCreated]: the tabs get a fresh state, so neither
            //"back" nor the Create tab can bring this filled-in form back.
            setValues(emptyForm());
            setImages([]);
            emitDataChanged("events");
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
            alert(getErrorMessage(e, t, t.eventForm.createFailed));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <Text style={styles.header} accessibilityRole="header">{t.eventForm.screenTitle}</Text>
            <ScrollView style={styles.container} contentContainerStyle={{ padding: Spacing.lg, paddingTop: 0 }}>
                <TouchableOpacity style={styles.photoBox} onPress={pickImages}>
                    {images.length > 0 ? (
                        <ScrollView horizontal>
                            {images.map((img) => (
                                <Image key={img.uri} source={{ uri: img.uri }} style={styles.thumb} />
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

                <TouchableOpacity style={styles.submit} onPress={handleCreate} disabled={submitting}>
                    <Text style={styles.submitText}>
                        {submitting ? t.eventForm.creating : t.eventForm.create}
                    </Text>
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
    thumb: { width: 80, height: 80, borderRadius: 8, marginRight: 8 },
    photoTitle: { fontWeight: "700", marginTop: 8 },
    photoSub: { color: Colors.light.muted, fontSize: 12 },
    submit: {
        backgroundColor: Colors.light.primary, borderRadius: 12,
        padding: 16, alignItems: "center", marginTop: Spacing.xl,
    },
    submitText: { color: Colors.light.white, fontWeight: "700", fontSize: 16 },
});
