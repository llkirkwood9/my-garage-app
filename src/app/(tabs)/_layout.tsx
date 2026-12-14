import { NativeTabs } from "expo-router/unstable-native-tabs";
import { Screens } from "../../Lib/Screens";

/**
 * The native tab bar - Liquid Glass on iOS 26, Material on Android: the garage, every reminder,
 * and settings.
 */
export default function TabsLayout() {
    return (
        <NativeTabs minimizeBehavior="onScrollDown">
            <NativeTabs.Trigger name="garage">
                <NativeTabs.Trigger.Label>{Screens.garage.title}</NativeTabs.Trigger.Label>
                <NativeTabs.Trigger.Icon
                    sf={{ default: "car", selected: "car.fill" }}
                    md="garage"
                />
            </NativeTabs.Trigger>
            <NativeTabs.Trigger name="reminders">
                <NativeTabs.Trigger.Label>{Screens.reminders.title}</NativeTabs.Trigger.Label>
                <NativeTabs.Trigger.Icon
                    sf={{ default: "bell", selected: "bell.fill" }}
                    md="notifications"
                />
            </NativeTabs.Trigger>
            <NativeTabs.Trigger name="settings">
                <NativeTabs.Trigger.Label>{Screens.settings.title}</NativeTabs.Trigger.Label>
                <NativeTabs.Trigger.Icon
                    sf={{ default: "gearshape", selected: "gearshape.fill" }}
                    md="settings"
                />
            </NativeTabs.Trigger>
        </NativeTabs>
    );
}
