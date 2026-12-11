import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import PhotoImage from "@/src/components/event/PhotoImage";
import PhotoViewer from "@/src/components/event/PhotoViewer";
import { useLanguage } from "@/src/context/LangaugeContext";
import { fmt } from "@/src/localization";
import { Colors } from "@/src/theme/colors";
import { EventPhoto } from "@/src/utils/imageUrl";

//fixed 4:3 box: the screen does not jump while photos load
const ASPECT = 3 / 4;

interface PhotoGalleryProps {
    photos: EventPhoto[];
}

// Swipeable photo header of the event detail screen: one photo per page, a "2/5" counter and dots,
// tap a photo to open it full screen. Give it key={eventId} so it starts at the first photo for every event.
export default function PhotoGallery({ photos }: PhotoGalleryProps) {
    const { t } = useLanguage();
    const { width } = useWindowDimensions();
    const height = Math.round(width * ASPECT);
    const listRef = useRef<FlatList<EventPhoto>>(null);
    const [index, setIndex] = useState(0);
    const [viewerIndex, setViewerIndex] = useState<number | null>(null);
    const count = photos.length;
    const current = Math.min(index, Math.max(0, count - 1));

    //the event was reloaded with fewer photos: stay on a photo that still exists
    useEffect(() => {
        if (index > 0 && index >= count) {
            const last = Math.max(0, count - 1);
            setIndex(last);
            listRef.current?.scrollToOffset({ offset: last * width, animated: false });
        }
    }, [count, index, width]);

    if (count === 0) {
        return (
            <View style={[styles.empty, { width, height }]}>
                <Ionicons name="image-outline" size={40} color={Colors.light.muted} />
                <Text style={styles.emptyText}>{t.event.noPhotos}</Text>
            </View>
        );
    }

    return (
        <View style={{ width, height }}>
            <FlatList
                ref={listRef}
                data={photos}
                keyExtractor={(p) => p.key}
                horizontal
                pagingEnabled
                scrollEnabled={count > 1}
                showsHorizontalScrollIndicator={false}
                getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
                onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
                renderItem={({ item, index: i }) => (
                    <Pressable onPress={() => setViewerIndex(i)} accessibilityRole="imagebutton"
                        accessibilityLabel={fmt(t.event.photoOf, { index: i + 1, total: count })}>
                        <PhotoImage uri={item.display} style={{ width, height }} recyclingKey={item.key} />
                    </Pressable>
                )}
            />

            {count > 1 ? (
                <>
                    <Text style={styles.counter}>{current + 1}/{count}</Text>
                    <View style={styles.dots} pointerEvents="none">
                        {photos.map((p, i) => (
                            <View key={p.key} style={[styles.dot, i === current && styles.dotActive]} />
                        ))}
                    </View>
                </>
            ) : null}

            {viewerIndex !== null ? (
                <PhotoViewer
                    photos={photos}
                    initialIndex={viewerIndex}
                    onClose={(last) => {
                        setViewerIndex(null);
                        //show the photo the user ended on
                        if (last !== current && last < count) {
                            setIndex(last);
                            listRef.current?.scrollToOffset({ offset: last * width, animated: false });
                        }
                    }}
                />
            ) : null}
        </View>
    );
}

const styles = StyleSheet.create({
    empty: { backgroundColor: Colors.light.border, alignItems: "center", justifyContent: "center" },
    emptyText: { color: Colors.light.textSecondary, marginTop: 6, fontWeight: "600" },
    counter: {
        position: "absolute", right: 12, bottom: 12, color: Colors.light.white, fontWeight: "700", fontSize: 12,
        backgroundColor: "rgba(0,0,0,0.5)", borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, overflow: "hidden",
    },
    dots: { position: "absolute", bottom: 16, left: 0, right: 0, flexDirection: "row", justifyContent: "center", gap: 6 },
    dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.55)" },
    dotActive: { width: 8, height: 8, borderRadius: 4, marginTop: -1, backgroundColor: Colors.light.white },
});
