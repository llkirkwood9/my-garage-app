import { useLocalSearchParams } from "expo-router";
import QuickPage from "../../Pages/QuickPage";

export default function Screen() {
    const { action } = useLocalSearchParams<{ action: string }>();
    return <QuickPage action={action} />;
}
