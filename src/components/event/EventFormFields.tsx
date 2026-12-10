import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";

import DateTimeField from "@/src/components/form/DateTimeField";
import { FilterChipGroup } from "@/src/components/ui/FilterChip";
import { EVENT_CATEGORIES } from "@/src/constants/categories";
import { useLanguage } from "@/src/context/LangaugeContext";
import { fmt, Translation } from "@/src/localization";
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

//returns a translated message, or null when the form is valid
export function validateEventForm(values: EventFormValues, t: Translation): string | null {
    if (!values.title.trim() || !values.category) return t.eventForm.titleCategoryRequired;
    if (values.endDate < values.startDate) return t.eventForm.endBeforeStart;
    return null;
}

//fields shared by CreateEvent and EditEventScreen
export default function EventFormFields({ values, onChange }: EventFormFieldsProps) {
    const { t } = useLanguage();
    return (
        <>
            <Text style={styles.label}>{t.eventForm.title}</Text>
            <TextInput
                style={styles.input}
                placeholder={t.eventForm.titlePlaceholder}
                value={values.title}
                onChangeText={(title) => onChange({ title })}
            />

            <Text style={styles.label}>{t.eventForm.description}</Text>
            <TextInput
                style={[styles.input, styles.multiline]}
                placeholder={t.eventForm.descriptionPlaceholder}
                multiline
                value={values.description}
                onChangeText={(description) => onChange({ description })}
            />

            <Text style={styles.label}>{t.eventForm.category}</Text>
            <FilterChipGroup value={values.category} onChange={(category) => onChange({ category })}
                options={EVENT_CATEGORIES.map((c) => ({ value: c, label: t.categories[c] }))} />

            <Text style={styles.label}>{t.eventForm.start}</Text>
            <DateTimeField value={values.startDate} onChange={(startDate) => onChange({ startDate })} />

            <Text style={styles.label}>{t.eventForm.end}</Text>
            <DateTimeField value={values.endDate} onChange={(endDate) => onChange({ endDate })} />

            <Text style={styles.label}>{t.eventForm.maxParticipants}</Text>
            <View style={styles.stepper}>
                <TouchableOpacity onPress={() => onChange({ maxParticipants: Math.max(1, values.maxParticipants - 1) })}>
                    <Ionicons name="remove" size={24} />
                </TouchableOpacity>
                <Text style={styles.stepperValue}>{fmt(values.maxParticipants === 1 ? t.eventForm.peopleOne : t.eventForm.people, { count: values.maxParticipants })}</Text>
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
    stepper: {
        flexDirection: "row", alignItems: "center", justifyContent: "space-between",
        borderWidth: 1, borderColor: Colors.light.border, borderRadius: 10, padding: 12,
    },
    stepperValue: { fontWeight: "700" },
});
