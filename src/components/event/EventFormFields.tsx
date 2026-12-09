import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

import DateTimeField from "@/src/components/form/DateTimeField";
import { EVENT_CATEGORIES } from "@/src/constants/categories";
import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";
import { EventCategory } from "@/src/types/event";

export interface EventFormValues {
    title: string;
    description: string;
    category: EventCategory | null;
    startDate: Date;
    endDate: Date;
    maxParticipants: number;
}

interface EventFormFieldsProps {
    values: EventFormValues;
    onChange: (patch: Partial<EventFormValues>) => void;
}

export function validateEventForm(values: EventFormValues): string | null {
    if (!values.title.trim() || !values.category) return "제목 및 카테고리가 필수입니다";
    if (values.endDate < values.startDate) return "종료일은 시작일보다 빠를 수 없습니다";
    return null;
}

//fields shared by CreateEvent and EditEventScreen
export default function EventFormFields({ values, onChange }: EventFormFieldsProps) {
    return (
        <>
            <Text style={styles.label}>Event Title</Text>
            <TextInput
                style={styles.input}
                placeholder="Give your event a great name"
                value={values.title}
                onChangeText={(title) => onChange({ title })}
            />

            <Text style={styles.label}>Description</Text>
            <TextInput
                style={[styles.input, styles.multiline]}
                placeholder="Describe what to expect..."
                multiline
                value={values.description}
                onChangeText={(description) => onChange({ description })}
            />

            <Text style={styles.label}>Category</Text>
            <View style={styles.chips}>
                {EVENT_CATEGORIES.map((c) => {
                    const selected = values.category === c.value;
                    return (
                        <TouchableOpacity
                            key={c.value}
                            style={[styles.chip, selected && styles.chipActive]}
                            onPress={() => onChange({ category: c.value })}
                        >
                            <Text style={selected ? styles.chipTextActive : styles.chipText}>{c.label}</Text>
                        </TouchableOpacity>
                    );
                })}
            </View>

            <Text style={styles.label}>Start</Text>
            <DateTimeField value={values.startDate} onChange={(startDate) => onChange({ startDate })} />

            <Text style={styles.label}>End</Text>
            <DateTimeField value={values.endDate} onChange={(endDate) => onChange({ endDate })} />

            <Text style={styles.label}>Max Participants</Text>
            <View style={styles.stepper}>
                <TouchableOpacity onPress={() => onChange({ maxParticipants: Math.max(1, values.maxParticipants - 1) })}>
                    <Ionicons name="remove" size={24} />
                </TouchableOpacity>
                <Text style={styles.stepperValue}>{values.maxParticipants} people</Text>
                <TouchableOpacity onPress={() => onChange({ maxParticipants: values.maxParticipants + 1 })}>
                    <Ionicons name="add" size={24} />
                </TouchableOpacity>
            </View>
        </>
    );
}

const styles = StyleSheet.create({
    label: { fontWeight: "700", marginTop: Spacing.md, marginBottom: 6 },
    input: {
        borderWidth: 1, borderColor: Colors.light.border, borderRadius: 10,
        padding: 12, backgroundColor: Colors.light.background,
    },
    multiline: { height: 100, textAlignVertical: "top" },
    chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    chip: {
        paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
        borderWidth: 1, borderColor: Colors.light.border,
    },
    chipActive: { backgroundColor: Colors.light.primary, borderColor: Colors.light.primary },
    chipText: { color: Colors.light.textBody },
    chipTextActive: { color: Colors.light.white, fontWeight: "600" },
    stepper: {
        flexDirection: "row", alignItems: "center", justifyContent: "space-between",
        borderWidth: 1, borderColor: Colors.light.border, borderRadius: 10, padding: 12,
    },
    stepperValue: { fontWeight: "700" },
});
