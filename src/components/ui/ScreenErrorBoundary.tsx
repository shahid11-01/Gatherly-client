import { Component, ErrorInfo, ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { logError } from "@/src/api/errors";
import { useLanguage } from "@/src/context/LangaugeContext";
import { Colors } from "@/src/theme/colors";
import ErrorState from "./ErrorState";

//last line of defence: an unexpected render error in one screen shows a retry message
//instead of crashing the whole app (red screen in dev, app close in release)
export default class ScreenErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        logError("screenRender", { error, componentStack: info.componentStack });
    }

    render() {
        if (this.state.failed) return <Fallback onRetry={() => this.setState({ failed: false })} />;
        return this.props.children;
    }
}

function Fallback({ onRetry }: { onRetry: () => void }) {
    const { t } = useLanguage();
    return (
        <View style={styles.container}>
            <ErrorState message={t.common.somethingWentWrong} onRetry={onRetry} />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background },
});
