import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { getErrorCode, getErrorMessage, logError } from "@/src/api/errors";
import RemoteImage from "@/src/components/ui/RemoteImage";
import { useAuth } from "@/src/context/AuthContext";
import { useLanguage } from "@/src/context/LangaugeContext";
import { fmt, translate } from "@/src/localization";
import * as userService from "@/src/services/userService";
import { Colors } from "@/src/theme/colors";
import { Spacing } from "@/src/theme/spacing";
import { AppStackParamList } from "@/src/types/navigation";
import { IMAGE_PICKER_OPTIONS, toUploadSource, withinUploadLimit } from "@/src/utils/upload";
import { validateEmail, validateName, validatePhone } from "@/src/utils/validation";

const PROVIDER_NAMES = { GOOGLE: "Google", KAKAO: "Kakao", LOCAL: "" } as const;

export default function EditProfileScreen() {
    const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
    const { user, refreshUser, updateProfile } = useAuth();
    const { t } = useLanguage();

    const [userName, setUserName] = useState(user?.userName ?? "");
    const [email, setEmail] = useState(user?.email ?? "");
    const [userPhone, setUserPhone] = useState(user?.userPhone ?? "");
    const [photo, setPhoto] = useState<string | null>(user?.profileImageUrl ?? null);
    const [busy, setBusy] = useState<null | "photo" | "profile" | "password">(null);

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const isLocal = user?.provider === "LOCAL";

    //back to the Profile tab (EditProfile is opened from there; popTo also works if it was not)
    const backToProfile = () => navigation.popTo("MainTabs", { screen: "Profile" });


    const pickPhoto = async () => {
        if (busy) return;
        try {
            const res = await ImagePicker.launchImageLibraryAsync(IMAGE_PICKER_OPTIONS);
            if (res.canceled) return;
            const { fitting: [asset] } = await withinUploadLimit([toUploadSource(res.assets[0])]);
            if (!asset) { alert(t.errorCodes.FILE_TOO_LARGE); return; }
            setBusy("photo");
            const url = await userService.uploadProfileImage(asset);
            setPhoto(url);
            alert(t.editProfile.photoUpdated);
            await refreshUser();
        } catch (e) {
            logError("uploadProfileImage", e);
            //an upload cut off mid-way has no error code: say the photo failed rather than "no connection"
            alert(getErrorCode(e) ? getErrorMessage(e, t, t.editProfile.photoUploadFailed) : t.editProfile.photoUploadFailed);
        } finally {
            setBusy(null);
        }
    };

    const handleSave = async () => {
        if (busy || !user) return;
        const name = userName.trim();
        const phone = userPhone.trim();
        //social accounts: the email is managed by Google/Kakao, so the current one is always sent back
        const newEmail = isLocal ? email.trim() : user.email;
        if (!name) { alert(t.editProfile.nameRequired); return; }
        const invalid = validateName(name)
            ?? (isLocal ? validateEmail(newEmail) : null)
            ?? (phone ? validatePhone(phone) : null);
        if (invalid) { alert(translate(t, invalid)); return; }
        try {
            setBusy("profile");
            //updates the server, stores new tokens if the email changed, and refreshes the signed-in user
            await updateProfile({ userName: name, email: newEmail, userPhone: phone });
            alert(t.editProfile.updated);
            backToProfile();
        } catch (e) {
            logError("updateUser", e);
            alert(getErrorMessage(e, t, t.editProfile.updateFailed));
        } finally {
            setBusy(null);
        }
    };

    const handleChangePassword = async () => {
        if (busy) return;
        if (!currentPassword || !newPassword) { alert(t.editProfile.passwordRequired); return; }
        if (newPassword !== confirmPassword) { alert(t.editProfile.passwordMismatch); return; }
        try {
            setBusy("password");
            await userService.changePassword({ currentPassword, newPassword });
            setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
            alert(t.editProfile.passwordChanged);
            //the backend keeps the current tokens valid after a password change, so the user stays signed in
            backToProfile();
        } catch (e) {
            logError("changePassword", e);
            alert(getErrorMessage(e, t, t.editProfile.passwordChangeFailed));
        } finally {
            setBusy(null);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={["top"]}>
            <ScrollView contentContainerStyle={{ padding: Spacing.lg }}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => navigation.goBack()}>
                        <Ionicons name="arrow-back" size={22} color={Colors.light.text} />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>{t.editProfile.title}</Text>
                    <View style={{ width: 22 }} />
                </View>

                {/* Photo */}
                <View style={styles.photoWrap}>
                    <RemoteImage
                        uri={photo}
                        style={styles.avatar}
                        fallbackStyle={styles.avatarPlaceholder}
                        fallback={<Ionicons name="person" size={36} color={Colors.light.muted} />}
                    />
                    <TouchableOpacity style={styles.cameraBtn} onPress={pickPhoto}>
                        <Ionicons name="camera" size={16} color={Colors.light.white} />
                    </TouchableOpacity>
                </View>
                <Text style={styles.changePhoto} onPress={pickPhoto}>{t.editProfile.changePhoto}</Text>

                {/* Fields */}
                <Text style={styles.label}>{t.fullName}</Text>
                <TextInput style={styles.input} value={userName} onChangeText={setUserName}
                    placeholder={t.editProfile.fullNamePlaceholder} />

                <Text style={styles.label}>{t.email}</Text>
                <TextInput editable={isLocal} style={[styles.input, !isLocal && styles.inputReadOnly]}
                    value={email} onChangeText={setEmail}
                    keyboardType="email-address" autoCapitalize="none" placeholder={t.email} />
                {!isLocal && user && (
                    <Text style={styles.hint}>
                        {fmt(t.editProfile.emailLocked, { provider: PROVIDER_NAMES[user.provider] })}
                    </Text>
                )}

                <Text style={styles.label}>{t.editProfile.phone}</Text>
                <TextInput style={styles.input} value={userPhone} onChangeText={setUserPhone}
                    keyboardType="phone-pad" placeholder={t.phonePlaceholder} />

                <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                    <Text style={styles.saveText}>{busy === "profile" ? t.common.saving : t.common.saveChanges}</Text>
                </TouchableOpacity>

                {/* Password section */}
                {isLocal && (
                    <>
                         <Text style={styles.section}>{t.editProfile.changePassword}</Text>
                        <TextInput style={styles.input} value={currentPassword} onChangeText={setCurrentPassword}
                            secureTextEntry placeholder={t.editProfile.currentPassword} />
                        <TextInput style={styles.input} value={newPassword} onChangeText={setNewPassword}
                            secureTextEntry placeholder={t.editProfile.newPassword} />
                        <TextInput style={styles.input} value={confirmPassword} onChangeText={setConfirmPassword}
                            secureTextEntry placeholder={t.editProfile.confirmPassword} />
                        <TouchableOpacity style={[styles.saveBtn, styles.pwBtn]} onPress={handleChangePassword}>
                            <Text style={styles.saveText}>{busy === "password" ? t.editProfile.updating : t.editProfile.updatePassword}</Text>
                        </TouchableOpacity>
                    </>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: Colors.light.background },
    header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: Spacing.lg },
    headerTitle: { fontSize: 18, fontWeight: "800" },
    photoWrap: { alignSelf: "center", marginTop: 8 },
    avatar: { width: 90, height: 90, borderRadius: 45 },
    avatarPlaceholder: { backgroundColor: Colors.light.border, justifyContent: "center", alignItems: "center" },
    cameraBtn: { position: "absolute", right: 0, bottom: 0, backgroundColor: Colors.light.primary, borderRadius: 14, padding: 6 },
    changePhoto: { color: Colors.light.primary, fontWeight: "700", textAlign: "center", marginTop: 8, marginBottom: Spacing.lg },
    label: { fontWeight: "700", marginTop: Spacing.md, marginBottom: 6 },
    input: { borderWidth: 1, borderColor: Colors.light.border, borderRadius: 10, padding: 12, backgroundColor: Colors.light.background, marginBottom: 4 },
    saveBtn: { backgroundColor: Colors.light.primary, borderRadius: 12, padding: 16, alignItems: "center", marginTop: Spacing.lg },
    pwBtn: { backgroundColor: Colors.light.text },
    saveText: { color: Colors.light.white, fontWeight: "700", fontSize: 16 },
    inputReadOnly: { backgroundColor: Colors.light.surfaceMuted, color: Colors.light.textSecondary },
    hint: { color: Colors.light.textSecondary, fontSize: 12, marginTop: 2 },
    section: { fontSize: 16, fontWeight: "800", marginTop: Spacing.xl, marginBottom: 8 },
});