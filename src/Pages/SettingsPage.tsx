import { Platform, View } from "react-native";
import Button from "../Components/Elements/Button";
import Card from "../Components/Elements/Card";
import Page from "../Components/Elements/Page";
import PageHeader from "../Components/Elements/PageHeader";
import SectionHeader from "../Components/Elements/SectionHeader";
import SegmentedControl from "../Components/Elements/SegmentedControl";
import SelectField from "../Components/Elements/SelectField";
import Text from "../Components/Elements/Text";
import TextField from "../Components/Elements/TextField";
import { useSettingsPage } from "../Hooks/useSettingsPage";
import type { DistanceUnit, ThemeChoice } from "../Models/Settings";
import { FormatHour } from "../Lib/Format";
import { Screens } from "../Lib/Screens";

const HOURS = Array.from({ length: 24 }, (_, hour) => ({ value: hour, label: FormatHour(hour) }));

/**
 * The settings tab: when inspection follow-ups and reminders notify, units, theme, and whether
 * notifications are on.
 */
const SettingsPage = () => {
    const {
        settings,
        numbers,
        allowed,
        scheduled,
        save,
        setNumber,
        commitNumber,
        enableNotifications,
        sendTest,
        resync,
    } = useSettingsPage();

    return (
        <Page>
            <PageHeader title={Screens.settings.title} />

            <View className="gap-2">
                <SectionHeader title="Notifications" />
                {Platform.OS === "web" ? (
                    <Card>
                        <Text className="text-sm text-zinc-600 dark:text-zinc-300">
                            Notifications come from the phone app. In the browser, reminders and
                            follow-ups show on the Reminders tab.
                        </Text>
                    </Card>
                ) : (
                    <Card className="gap-3">
                        <Text className="text-sm text-zinc-600 dark:text-zinc-300">
                            {allowed === null
                                ? "Checking..."
                                : allowed
                                  ? `Notifications are on. ${scheduled ?? 0} scheduled.`
                                  : "Notifications are off, so reminders only show inside the app."}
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
                )}
            </View>

            <View className="gap-2">
                <SectionHeader title="Inspection follow-ups" />
                <Card className="gap-3">
                    <Text className="text-sm text-zinc-600 dark:text-zinc-300">
                        Days after an inspection before a yellow or red item reminds you. Each item
                        can override this.
                    </Text>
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
                    <Text className="text-xs text-zinc-500 dark:text-zinc-400">
                        Changes apply to inspections saved from now on.
                    </Text>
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
                    <Text className="text-xs text-zinc-500 dark:text-zinc-400">
                        A reminder counts as due soon this far ahead, and notifies then and again
                        when it&apos;s due. Mileage reminders notify when you log an odometer
                        reading that reaches them.
                    </Text>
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

            <Text className="text-center text-xs text-zinc-500 dark:text-zinc-400">
                Everything is stored on this device only.
            </Text>
        </Page>
    );
};

export default SettingsPage;
