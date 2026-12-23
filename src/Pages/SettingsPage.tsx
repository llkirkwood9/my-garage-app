import { Platform, View } from "react-native";
import Button from "../Components/Elements/Button";
import Card from "../Components/Elements/Card";
import ConfirmationModal from "../Components/Elements/ConfirmationModal";
import Page from "../Components/Elements/Page";
import PageHeader from "../Components/Elements/PageHeader";
import SectionHeader from "../Components/Elements/SectionHeader";
import SegmentedControl from "../Components/Elements/SegmentedControl";
import SelectField from "../Components/Elements/SelectField";
import Text from "../Components/Elements/Text";
import TextField from "../Components/Elements/TextField";
import ToggleRow from "../Components/Elements/ToggleRow";
import { useSettingsPage } from "../Hooks/useSettingsPage";
import type { DistanceUnit, ThemeChoice } from "../Models/Settings";
import { FormatHour, FormatShortDate } from "../Lib/Format";
import { Screens } from "../Lib/Screens";
import { APP_VERSION } from "../Lib/Version";

const HOURS = Array.from({ length: 24 }, (_, hour) => ({ value: hour, label: FormatHour(hour) }));

/**
 * The settings tab: when inspection follow-ups and reminders notify, units, theme, whether
 * notifications are on, backups, and the app's version.
 */
const SettingsPage = () => {
    const {
        settings,
        numbers,
        allowed,
        scheduled,
        save,
        setAppLock,
        setNumber,
        commitNumber,
        enableNotifications,
        sendTest,
        resync,
        busy,
        lastBackup,
        backup,
        backUp,
        pickBackup,
        restore,
        cancelRestore,
    } = useSettingsPage();

    return (
        <Page>
            <PageHeader title={Screens.settings.title} />

            {Platform.OS !== "web" && (
                <View className="gap-2">
                    <SectionHeader title="Notifications" />
                    <Card className="gap-3">
                        <Text className="text-sm text-zinc-600 dark:text-zinc-300">
                            {allowed === null
                                ? "Checking..."
                                : allowed
                                  ? `On · ${scheduled ?? 0} scheduled`
                                  : "Off"}
                        </Text>
                        <View className="flex-row flex-wrap gap-2">
                            {allowed === false && (
                                <Button
                                    text="Turn on"
                                    icon="fa-solid fa-bell"
                                    onClick={enableNotifications}
                                />
                            )}
                            {allowed && (
                                <>
                                    <Button
                                        text="Send test"
                                        icon="fa-solid fa-paper-plane"
                                        onClick={sendTest}
                                        className="bg-zinc-600 dark:bg-zinc-600"
                                    />
                                    <Button
                                        text="Reschedule all"
                                        icon="fa-solid fa-rotate"
                                        onClick={resync}
                                        className="bg-zinc-600 dark:bg-zinc-600"
                                    />
                                </>
                            )}
                        </View>
                        <SelectField
                            label="Send notifications at"
                            value={settings.notifyHour}
                            options={HOURS}
                            onChange={(notifyHour) => save({ notifyHour })}
                        />
                    </Card>
                </View>
            )}

            <View className="gap-2">
                <SectionHeader title="Inspection follow-ups" />
                <Card className="gap-3">
                    <View className="flex-row gap-3">
                        <TextField
                            label="Yellow (days)"
                            value={numbers.yellowFollowUpDays}
                            onChange={(text) => setNumber("yellowFollowUpDays", text)}
                            onBlur={() => commitNumber("yellowFollowUpDays")}
                            inputMode="numeric"
                            className="flex-1"
                        />
                        <TextField
                            label="Red (days)"
                            value={numbers.redFollowUpDays}
                            onChange={(text) => setNumber("redFollowUpDays", text)}
                            onBlur={() => commitNumber("redFollowUpDays")}
                            inputMode="numeric"
                            className="flex-1"
                        />
                    </View>
                </Card>
            </View>

            <View className="gap-2">
                <SectionHeader title="Maintenance reminders" />
                <Card className="gap-3">
                    <View className="flex-row gap-3">
                        <TextField
                            label="Heads-up (days before)"
                            value={numbers.reminderLeadDays}
                            onChange={(text) => setNumber("reminderLeadDays", text)}
                            onBlur={() => commitNumber("reminderLeadDays")}
                            inputMode="numeric"
                            className="flex-1"
                        />
                        <TextField
                            label={`Heads-up (${settings.distanceUnit} before)`}
                            value={numbers.reminderLeadDistance}
                            onChange={(text) => setNumber("reminderLeadDistance", text)}
                            onBlur={() => commitNumber("reminderLeadDistance")}
                            inputMode="numeric"
                            className="flex-1"
                        />
                    </View>
                </Card>
            </View>

            <View className="gap-2">
                <SectionHeader title="Display" />
                <Card className="gap-3">
                    <Text className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                        Distance
                    </Text>
                    <SegmentedControl<DistanceUnit>
                        label="Distance unit"
                        value={settings.distanceUnit}
                        onChange={(distanceUnit) => save({ distanceUnit })}
                        options={[
                            { value: "mi", label: "Miles" },
                            { value: "km", label: "Kilometres" },
                        ]}
                    />
                    <Text className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                        Theme
                    </Text>
                    <SegmentedControl<ThemeChoice>
                        label="Theme"
                        value={settings.theme}
                        onChange={(theme) => save({ theme })}
                        options={[
                            { value: "system", label: "System" },
                            { value: "light", label: "Light" },
                            { value: "dark", label: "Dark" },
                        ]}
                    />
                </Card>
            </View>

            {Platform.OS !== "web" && (
                <View className="gap-2">
                    <SectionHeader title="Security" />
                    <Card>
                        <ToggleRow
                            label="Lock the app"
                            value={settings.appLock}
                            onChange={setAppLock}
                        />
                    </Card>
                </View>
            )}

            <View className="gap-2">
                <SectionHeader
                    title="Backup"
                    detail={lastBackup ? `Last: ${FormatShortDate(lastBackup)}` : "Never backed up"}
                />
                <Card className="flex-row gap-2">
                    <Button
                        text="Back up"
                        icon="fa-solid fa-upload"
                        onClick={backUp}
                        loading={busy === "backup"}
                        disabled={busy !== null}
                        className="flex-1"
                    />
                    <Button
                        text="Restore"
                        icon="fa-solid fa-download"
                        onClick={pickBackup}
                        loading={busy === "restore"}
                        disabled={busy !== null}
                        className="flex-1 bg-zinc-600 dark:bg-zinc-600"
                    />
                </Card>
            </View>

            <Text className="text-center text-sm text-zinc-500 dark:text-zinc-400">
                Version {APP_VERSION}
            </Text>

            {backup && (
                <ConfirmationModal
                    title="Replace everything?"
                    message={`Everything in Wrenchkeeper will be replaced by the backup from ${FormatShortDate(backup.data.date)} (${backup.vehicleCount} vehicle${backup.vehicleCount === 1 ? "" : "s"}).`}
                    confirmText="Replace"
                    destructive
                    onConfirm={restore}
                    onCancel={cancelRestore}
                />
            )}
        </Page>
    );
};

export default SettingsPage;
