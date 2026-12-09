import { ActivityIndicator, StyleSheet, View } from "react-native";

import { Colors } from "@/src/theme/colors";

//full-area spinner for screens that are loading their first data
export default function Loading() {
    return (
        <View style={styles.container}>
            <ActivityIndicator size="large" color={Colors.light.primary} />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
});
