import { ReactNode, useState } from "react";
import { Image, ImageResizeMode, ImageStyle, StyleProp, View, ViewStyle } from "react-native";

import { resolveImageUrl } from "@/src/utils/imageUrl";

interface RemoteImageProps {
    //raw value from the backend (absolute or relative) or a local file:// uri
    uri: string | null | undefined;
    style: StyleProp<ImageStyle>;
    //shown when there is no image or it failed to load
    fallbackStyle?: StyleProp<ViewStyle>;
    fallback?: ReactNode;
    resizeMode?: ImageResizeMode;
}

// Image for server-hosted pictures: resolves the URL against the API origin and falls back to a
// placeholder when there is no image or the request fails (e.g. a 404 for a file missing on the server),
// instead of leaving an empty box.
export default function RemoteImage({ uri, style, fallbackStyle, fallback, resizeMode = "cover" }: RemoteImageProps) {
    const resolved = resolveImageUrl(uri);
    const [failedUri, setFailedUri] = useState<string | null>(null);

    if (!resolved || failedUri === resolved) {
        return <View style={[style as StyleProp<ViewStyle>, fallbackStyle]}>{fallback}</View>;
    }

    return (
        <Image
            source={{ uri: resolved }}
            style={style}
            resizeMode={resizeMode}
            onError={(e) => {
                if (__DEV__) console.log(`[image] failed to load ${resolved}: ${e.nativeEvent.error}`);
                setFailedUri(resolved);
            }}
        />
    );
}
