import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { FlatList, Modal, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector, GestureHandlerRootView } from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import PhotoImage from "@/src/components/event/PhotoImage";
import { useLanguage } from "@/src/context/LangaugeContext";
import { fmt } from "@/src/localization";
import { Colors } from "@/src/theme/colors";
import { EventPhoto } from "@/src/utils/imageUrl";

const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;

interface PhotoViewerProps {
    photos: EventPhoto[];
    initialIndex: number;
    //called with the photo that was showing, so the gallery behind can follow
    onClose: (index: number) => void;
}

// Full-screen photo viewer: swipe between photos, pinch or double-tap to zoom, drag while zoomed.
// Render it only while open (it starts at initialIndex when mounted).
export default function PhotoViewer({ photos, initialIndex, onClose }: PhotoViewerProps) {
    const { t } = useLanguage();
    const { width, height } = useWindowDimensions();
    const insets = useSafeAreaInsets();
    const start = Math.min(Math.max(0, initialIndex), Math.max(0, photos.length - 1));
    const [index, setIndex] = useState(start);
    //a zoomed photo owns horizontal drags; the pager only scrolls at 1x
    const [zoomed, setZoomed] = useState(false);
    const close = () => onClose(index);

    return (
        <Modal visible animationType="fade" onRequestClose={close} statusBarTranslucent>
            <GestureHandlerRootView style={styles.root}>
                <FlatList
                    data={photos}
                    keyExtractor={(p) => p.key}
                    horizontal
                    pagingEnabled
                    scrollEnabled={!zoomed && photos.length > 1}
                    showsHorizontalScrollIndicator={false}
                    initialScrollIndex={start}
                    getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
                    onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
                    renderItem={({ item, index: i }) => (
                        <ZoomablePhoto
                            photo={item}
                            width={width}
                            height={height}
                            active={i === index}
                            onZoomChange={setZoomed}
                            label={fmt(t.event.photoOf, { index: i + 1, total: photos.length })}
                        />
                    )}
                />
                <View style={[styles.topBar, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
                    <TouchableOpacity style={styles.close} onPress={close} accessibilityRole="button"
                        accessibilityLabel={t.event.closePhoto} hitSlop={12}>
                        <Ionicons name="close" size={24} color={Colors.light.white} />
                    </TouchableOpacity>
                    {photos.length > 1 ? (
                        <Text style={styles.counter}>{index + 1}/{photos.length}</Text>
                    ) : null}
                </View>
            </GestureHandlerRootView>
        </Modal>
    );
}

interface ZoomablePhotoProps {
    photo: EventPhoto;
    width: number;
    height: number;
    //false once the user swiped to another photo: the zoom is reset
    active: boolean;
    onZoomChange: (zoomed: boolean) => void;
    label: string;
}

function clamp(value: number, max: number): number {
    "worklet";
    return Math.min(max, Math.max(-max, value));
}

function ZoomablePhoto({ photo, width, height, active, onZoomChange, label }: ZoomablePhotoProps) {
    const scale = useSharedValue(1);
    const savedScale = useSharedValue(1);
    const tx = useSharedValue(0);
    const ty = useSharedValue(0);
    const savedTx = useSharedValue(0);
    const savedTy = useSharedValue(0);
    const [zoomed, setZoomed] = useState(false);

    const report = (value: boolean) => {
        setZoomed(value);
        onZoomChange(value);
    };

    useEffect(() => {
        if (active) return;
        scale.value = 1;
        savedScale.value = 1;
        tx.value = 0;
        ty.value = 0;
        savedTx.value = 0;
        savedTy.value = 0;
        setZoomed(false);
    }, [active, scale, savedScale, tx, ty, savedTx, savedTy]);

    const pinch = Gesture.Pinch()
        .onUpdate((e) => {
            scale.value = Math.min(MAX_SCALE, Math.max(1, savedScale.value * e.scale));
        })
        .onEnd(() => {
            if (scale.value <= 1.05) {
                scale.value = withTiming(1);
                savedScale.value = 1;
                tx.value = withTiming(0);
                ty.value = withTiming(0);
                savedTx.value = 0;
                savedTy.value = 0;
                scheduleOnRN(report, false);
                return;
            }
            savedScale.value = scale.value;
            //zoomed out a bit: keep the photo inside the screen
            const maxX = (width * (scale.value - 1)) / 2;
            const maxY = (height * (scale.value - 1)) / 2;
            tx.value = withTiming(clamp(tx.value, maxX));
            ty.value = withTiming(clamp(ty.value, maxY));
            savedTx.value = clamp(tx.value, maxX);
            savedTy.value = clamp(ty.value, maxY);
            scheduleOnRN(report, true);
        });

    const pan = Gesture.Pan()
        .enabled(zoomed)
        .averageTouches(true)
        .onUpdate((e) => {
            const maxX = (width * (scale.value - 1)) / 2;
            const maxY = (height * (scale.value - 1)) / 2;
            tx.value = clamp(savedTx.value + e.translationX, maxX);
            ty.value = clamp(savedTy.value + e.translationY, maxY);
        })
        .onEnd(() => {
            savedTx.value = tx.value;
            savedTy.value = ty.value;
        });

    const doubleTap = Gesture.Tap()
        .numberOfTaps(2)
        .onEnd(() => {
            const zoomIn = savedScale.value <= 1;
            const target = zoomIn ? DOUBLE_TAP_SCALE : 1;
            scale.value = withTiming(target);
            savedScale.value = target;
            tx.value = withTiming(0);
            ty.value = withTiming(0);
            savedTx.value = 0;
            savedTy.value = 0;
            scheduleOnRN(report, zoomIn);
        });

    const animated = useAnimatedStyle(() => ({
        transform: [{ translateX: tx.value }, { translateY: ty.value }, { scale: scale.value }],
    }));

    return (
        <GestureDetector gesture={Gesture.Simultaneous(pinch, pan, doubleTap)}>
            <View style={{ width, height }} collapsable={false}>
                <Animated.View style={[styles.fill, animated]}>
                    <PhotoImage uri={photo.display} style={styles.fill} contentFit="contain" dark
                        recyclingKey={photo.key} accessibilityLabel={label} />
                </Animated.View>
            </View>
        </GestureDetector>
    );
}

const styles = StyleSheet.create({
    root: { flex: 1, backgroundColor: Colors.light.black },
    fill: { flex: 1 },
    topBar: {
        position: "absolute", top: 0, left: 0, right: 0,
        flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16,
    },
    close: { backgroundColor: "rgba(255,255,255,0.15)", borderRadius: 20, padding: 8 },
    counter: {
        color: Colors.light.white, fontWeight: "700", backgroundColor: "rgba(255,255,255,0.15)",
        borderRadius: 12, paddingHorizontal: 10, paddingVertical: 4, overflow: "hidden",
    },
});
