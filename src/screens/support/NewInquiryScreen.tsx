import { Ionicons } from "@expo/vector-icons";
import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { useState } from "react";
import {
    ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text,
    TouchableOpacity, View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { describeError, isNotFound, logError } from "@/src/api/errors";
import AdminHeader from "@/src/components/admin/AdminHeader";
import TextField from "@/src/components/form/TextField";
import { FilterChips } from "@/src/components/ui/Chip";
import ErrorState from "@/src/components/ui/ErrorState";
import { useToast } from "@/src/components/ui/Toast";
import { useLanguage } from "@/src/context/LangaugeContext";
import { fmt } from "@/src/localization";
import * as eventService from "@/src/services/eventService";
import * as inquiryService from "@/src/services/inquiryService";
import { Colors } from "@/src/theme/colors";
import { Radius } from "@/src/theme/radius";
import { Spacing } from "@/src/theme/spacing";
import { EventResponse } from "@/src/types/event";
import {
    INQUIRY_CATEGORIES, INQUIRY_MESSAGE_MAX, INQUIRY_SUBJECT_MAX, InquiryCategory,
} from "@/src/types/inquiry";
import { AppStackParamList } from "@/src/types/navigation";
import { emitDataChanged } from "@/src/utils/dataEvents";
import { formatEventDate } from "@/src/utils/date";

interface PickedEvent {
    eventId: number;
    title: string;
}

export default function NewInquiryScreen() {
    const navigation = useNavigation();
    const route = useRoute<RouteProp<AppStackParamList, "NewInquiry">>();
    const preset = route.params?.eventId != null
        ? { eventId: route.params.eventId, title: route.params.eventTitle ?? "" }
        : null;
    const { t } = useLanguage();
    const { showToast } = useToast();

    const [category, setCategory] = useState<InquiryCategory>(preset ? "EVENT" : "OTHER");
    const [event, setEvent] = useState<PickedEvent | null>(preset);
    const [subject, setSubject] = useState("");
    const [message, setMessage] = useState("");
    const [errors, setErrors] = useState<{ subject?: string; message?: string }>({});
    const [sending, setSending] = useState(false);
    const [pickerOpen, setPickerOpen] = useState(false);

    const validate = () => {
        const next: { subject?: string; message?: string } = {};
        if (!subject.trim()) next.subject = t.support.subjectRequired;
        else if (subject.trim().length > INQUIRY_SUBJECT_MAX) next.subject = fmt(t.support.tooLong, { max: INQUIRY_SUBJECT_MAX });
        if (!message.trim()) next.message = t.support.messageRequired;
        else if (message.trim().length > INQUIRY_MESSAGE_MAX) next.message = fmt(t.support.tooLong, { max: INQUIRY_MESSAGE_MAX });
        return next;
    };

    const submit = async () => {
        if (sending) return;
        const found = validate();
        setErrors(found);
        if (found.subject || found.message) return;
        try {
            setSending(true);
            await inquiryService.createInquiry({
                category,
                eventId: event?.eventId ?? null,
                subject: subject.trim(),
                message: message.trim(),
            });
            emitDataChanged("myInquiries");
            showToast(t.support.sent);
            navigation.goBack();
        } catch (e) {
            logError("createInquiry", e);
            //404 = the chosen event was deleted in the meantime
            if (event && isNotFound(e)) setEvent(null);
            showToast(describeError(e, t, t.support.sendFailed), "error");
        } finally {
            setSending(false);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
            <AdminHeader title={t.support.formTitle} back />
            <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
                <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
                    <Text style={styles.label}>{t.support.category}</Text>
                    <FilterChips scroll={false} value={category} onChange={setCategory}
                        options={INQUIRY_CATEGORIES.map((c) => ({ value: c, label: t.inquiry.category[c] }))} />

                    <Text style={styles.label}>{t.support.event}</Text>
                    <TouchableOpacity style={styles.picker} onPress={() => setPickerOpen(true)} accessibilityRole="button">
                        <Ionicons name="calendar-outline" size={20} color={event ? Colors.light.primary : Colors.light.muted} />
                        <Text style={[styles.pickerText, !event && styles.placeholder]} numberOfLines={1}>
                            {event ? event.title : t.support.chooseEvent}
                        </Text>
                        {event ? (
                            <TouchableOpacity onPress={() => setEvent(null)} hitSlop={10} accessibilityRole="button"
                                accessibilityLabel={t.support.noEvent}>
                                <Ionicons name="close-circle" size={20} color={Colors.light.textSecondary} />
                            </TouchableOpacity>
                        ) : <Ionicons name="chevron-down" size={18} color={Colors.light.muted} />}
                    </TouchableOpacity>

                    <TextField label={t.support.subject} value={subject} maxLength={INQUIRY_SUBJECT_MAX}
                        placeholder={t.support.subjectPlaceholder} error={errors.subject}
                        onChangeText={(v) => { setSubject(v); setErrors((e) => ({ ...e, subject: undefined })); }} />
                    <TextField label={t.support.message} value={message} maxLength={INQUIRY_MESSAGE_MAX} multiline
                        placeholder={t.support.messagePlaceholder} error={errors.message}
                        onChangeText={(v) => { setMessage(v); setErrors((e) => ({ ...e, message: undefined })); }} />
                </ScrollView>
                <View style={styles.bottom}>
                    <TouchableOpacity style={[styles.sendBtn, sending && styles.disabled]} onPress={submit} disabled={sending}
                        accessibilityRole="button">
                        {sending ? <ActivityIndicator color={Colors.light.white} /> : (
                            <>
                                <Ionicons name="send" size={16} color={Colors.light.white} />
                                <Text style={styles.sendText}>{t.support.send}</Text>
                            </>
                        )}
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>

            <EventPicker
                visible={pickerOpen}
                onClose={() => setPickerOpen(false)}
                onPick={(picked) => {
                    setEvent(picked);
                    if (picked) setCategory("EVENT");
                    setPickerOpen(false);
                }}
            />
        </SafeAreaView>
    );
}

//bottom sheet listing the user's hosted, joined and pending events
function EventPicker({ visible, onClose, onPick }: {
    visible: boolean; onClose: () => void; onPick: (event: PickedEvent | null) => void;
}) {
    const { t, locale } = useLanguage();
    const [events, setEvents] = useState<EventResponse[] | null>(null);
    const [error, setError] = useState<unknown>(null);

    const load = async () => {
        try {
            setError(null);
            setEvents(null);
            const pages = await Promise.all([
                eventService.getHosted(0), eventService.getJoined(0), eventService.getPending(0),
            ]);
            const seen = new Set<number>();
            setEvents(pages.flatMap((p) => p.events).filter((e) => {
                if (seen.has(e.eventId)) return false;
                seen.add(e.eventId);
                return true;
            }));
        } catch (e) {
            logError("inquiryEventPicker", e);
            setError(e);
        }
    };

    return (
        <Modal visible={visible} transparent animationType="slide" onShow={load} onRequestClose={onClose}>
            <Pressable style={styles.backdrop} onPress={onClose}>
                <Pressable style={styles.sheet} onPress={() => undefined}>
                    <View style={styles.sheetHeader}>
                        <Text style={styles.sheetTitle}>{t.support.chooseEvent}</Text>
                        <TouchableOpacity onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel={t.common.close}>
                            <Ionicons name="close" size={24} color={Colors.light.text} />
                        </TouchableOpacity>
                    </View>
                    {error ? (
                        <ErrorState compact message={describeError(error, t, t.myEvents.loadFailed)} onRetry={load} />
                    ) : !events ? (
                        <ActivityIndicator style={{ margin: Spacing.lg }} color={Colors.light.primary} />
                    ) : (
                        <FlatList
                            data={events}
                            keyExtractor={(e) => String(e.eventId)}
                            ListHeaderComponent={(
                                <TouchableOpacity style={styles.option} onPress={() => onPick(null)} accessibilityRole="button">
                                    <Ionicons name="remove-circle-outline" size={20} color={Colors.light.textSecondary} />
                                    <Text style={styles.optionTitle}>{t.support.noEvent}</Text>
                                </TouchableOpacity>
                            )}
                            ListEmptyComponent={<Text style={styles.empty}>{t.support.noEventsToChoose}</Text>}
                            renderItem={({ item }) => (
                                <TouchableOpacity style={styles.option} accessibilityRole="button"
                                    onPress={() => onPick({ eventId: item.eventId, title: item.title })}>
                                    <Ionicons name="calendar-outline" size={20} color={Colors.light.primary} />
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.optionTitle} numberOfLines={1}>{item.title}</Text>
                                        <Text style={styles.optionMeta}>{formatEventDate(item.startDate, locale)}</Text>
                                    </View>
                                </TouchableOpacity>
                            )}
                        />
                    )}
                </Pressable>
            </Pressable>
        </Modal>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background },
    scroll: { padding: Spacing.lg, paddingTop: Spacing.sm, paddingBottom: Spacing.xl },
    label: { fontWeight: "700", color: Colors.light.text, marginTop: Spacing.md, marginBottom: 6 },
    picker: {
        flexDirection: "row", alignItems: "center", gap: Spacing.sm, minHeight: 50, paddingHorizontal: 14,
        borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.light.border, backgroundColor: Colors.light.surface,
    },
    pickerText: { flex: 1, color: Colors.light.text, fontSize: 15 },
    placeholder: { color: Colors.light.muted },
    bottom: { padding: Spacing.lg, paddingTop: Spacing.sm },
    sendBtn: {
        flexDirection: "row", gap: Spacing.sm, justifyContent: "center", alignItems: "center",
        backgroundColor: Colors.light.primary, borderRadius: Radius.md, minHeight: 52,
    },
    sendText: { color: Colors.light.white, fontWeight: "700", fontSize: 16 },
    disabled: { opacity: 0.6 },
    backdrop: { flex: 1, backgroundColor: "rgba(15,23,42,0.45)", justifyContent: "flex-end" },
    sheet: {
        backgroundColor: Colors.light.surface, borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl,
        maxHeight: "70%", paddingBottom: Spacing.lg,
    },
    sheetHeader: {
        flexDirection: "row", justifyContent: "space-between", alignItems: "center",
        padding: Spacing.lg, paddingBottom: Spacing.sm,
    },
    sheetTitle: { fontSize: 18, fontWeight: "800", color: Colors.light.text },
    option: {
        flexDirection: "row", alignItems: "center", gap: Spacing.md, minHeight: 56,
        paddingHorizontal: Spacing.lg, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.light.border,
    },
    optionTitle: { fontWeight: "600", color: Colors.light.text, fontSize: 15 },
    optionMeta: { color: Colors.light.textSecondary, fontSize: 12 },
    empty: { color: Colors.light.muted, textAlign: "center", padding: Spacing.lg },
});
