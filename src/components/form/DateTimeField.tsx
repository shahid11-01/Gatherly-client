import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { useLanguage } from "@/src/context/LangaugeContext";
import { Colors } from "@/src/theme/colors";
import { formatDate, formatTime } from "@/src/utils/date";

interface DateTimeFieldProps {
    value: Date;
    onChange: (date: Date) => void;
}

// Android has no combined date+time dialog, so it gets separate date and time buttons.
export default function DateTimeField({ value, onChange }: DateTimeFieldProps) {
    const { locale } = useLanguage();

    if (Platform.OS !== "android") {
        return (
            <DateTimePicker
                value={value}
                mode="datetime"
                display="compact"
                locale={locale}
                style={styles.ios}
                onChange={(_event, selected) => { if (selected) onChange(selected); }}
            />
        );
    }

    const open = (mode: "date" | "time") => {
        DateTimePickerAndroid.open({
            value,
            mode,
            is24Hour: false,
            onChange: (_event, selected) => { if (selected) onChange(selected); },
        });
    };

    return (
        <View style={styles.row}>
            <TouchableOpacity style={styles.input} onPress={() => open("date")}>
                <Text>{formatDate(value, locale)}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.input} onPress={() => open("time")}>
                <Text>{formatTime(value, locale)}</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: "row", gap: 10 },
    input: {
        flex: 1, borderWidth: 1, borderColor: Colors.light.border, borderRadius: 10,
        padding: 12, backgroundColor: Colors.light.background,
    },
    ios: { alignSelf: "flex-start" },
});
