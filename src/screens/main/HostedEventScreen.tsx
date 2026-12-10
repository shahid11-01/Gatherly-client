import { RouteProp, useNavigation, useRoute } from "@react-navigation/native";
import { StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import EventDetailsView from "@/src/components/event/EventDetailsView";
import ErrorState from "@/src/components/ui/ErrorState";
import Loading from "@/src/components/ui/Loading";
import { useLanguage } from "@/src/context/LangaugeContext";
import { useEvent } from "@/src/hooks/useEvent";
import { Colors } from "@/src/theme/colors";
import { AppStackParamList } from "@/src/types/navigation";

export default function HostedEventScreen() {
    const navigation = useNavigation();
    const { t } = useLanguage();
    const route = useRoute<RouteProp<AppStackParamList, "HostedEventScreen">>();
    const { event, loading, error, reload } = useEvent(route.params.eventId);

    if (!event) {
        return (
            <SafeAreaView style={styles.screen}>
                {loading ? <Loading /> : <ErrorState message={error ?? t.event.notFound} onRetry={reload} onBack={() => navigation.goBack()} />}
            </SafeAreaView>
        );
    }

    return <EventDetailsView event={event} isHost />;
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: Colors.light.background },
});
