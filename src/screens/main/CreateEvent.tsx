import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { Image, ScrollView, StyleSheet, Text, TouchableOpacity } from "react-native";

import { getErrorMessage, logError } from "@/src/api/errors";
import EventFormFields, { EventFormValues, validateEventForm } from "@/src/components/event/EventFormFields";
import * as eventService from "@/src/services/eventService";
import * as imageService from "@/src/services/imageService";
import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";
import { toLocalDateTimeString } from "@/src/utils/date";

const MAX_IMAGES = 5;

export default function CreateEvent() {
    const [images, setImages] = useState<string[]>([]);
    const [values, setValues] = useState<EventFormValues>({
        title: "",
        description: "",
        category: null,
        startDate: new Date(),
        endDate: new Date(),
        maxParticipants: 1,
    });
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
                setImages(result.assets.map((a) => a.uri).slice(0, MAX_IMAGES));
            }
        } catch (e) {
            logError("pickImages", e);
        }
    };

    const handleCreate = async () => {
        const invalid = validateEventForm(values);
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
            alert("이벤트가 생성되었습니다");
        } catch (e) {
            logError("createEvent", e);
            alert(getErrorMessage(e, "이벤트 생성 실패"));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <ScrollView style={styles.container} contentContainerStyle={{ padding: Spacing.lg }}>
            <TouchableOpacity style={styles.photoBox} onPress={pickImages}>
                {images.length > 0 ? (
                    <ScrollView horizontal>
                        {images.map((uri) => (
                            <Image key={uri} source={{ uri }} style={styles.thumb} />
                        ))}
                    </ScrollView>
                ) : (
                    <>
                        <Ionicons name="image-outline" size={32} color={Colors.light.primary} />
                        <Text style={styles.photoTitle}>Add Event Photos</Text>
                        <Text style={styles.photoSub}>Upload up to {MAX_IMAGES} images</Text>
                    </>
                )}
            </TouchableOpacity>

            <EventFormFields values={values} onChange={(patch) => setValues((v) => ({ ...v, ...patch }))} />

            <TouchableOpacity style={styles.submit} onPress={handleCreate} disabled={submitting}>
                <Text style={styles.submitText}>
                    {submitting ? "Creating..." : "⚡ Create Event"}
                </Text>
            </TouchableOpacity>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background },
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
