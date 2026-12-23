import { View } from "react-native";
import Card from "../Elements/Card";
import Text from "../Elements/Text";
import type { Expense } from "../../Models/Expense";
import { EXPENSE_REPEATS } from "../../Lib/ExpenseRules";
import { FormatCurrency, FormatShortDate } from "../../Lib/Format";

type Props = {
    expense: Expense;
    onPress: () => void;
};

/**
 * One expense. Tap it to edit.
 */
const ExpenseRow = ({ expense, onPress }: Props) => {
    const repeats = EXPENSE_REPEATS.find(
        (r) => r.value !== null && r.value === expense.repeatMonths
    );
    return (
        <Card
            onPress={onPress}
            label={`${expense.title || expense.category} ${FormatShortDate(expense.expenseDate)}`}
            className="flex-row items-center gap-3"
        >
            <View className="flex-1 gap-0.5">
                <Text className="text-base font-semibold" numberOfLines={1}>
                    {expense.title || expense.category}
                </Text>
                <Text className="text-sm text-zinc-600 dark:text-zinc-300">
                    {[
                        repeats
                            ? `${repeats.label} from ${FormatShortDate(expense.expenseDate)}`
                            : FormatShortDate(expense.expenseDate),
                        expense.endDate ? `until ${FormatShortDate(expense.endDate)}` : "",
                    ]
                        .filter(Boolean)
                        .join(" ")}
                </Text>
                {expense.title ? (
                    <Text className="text-xs text-zinc-500 dark:text-zinc-400">
                        {expense.category}
                    </Text>
                ) : null}
            </View>
            <Text className="text-base font-semibold tabular-nums">
                {FormatCurrency(expense.costCents)}
            </Text>
        </Card>
    );
};

export default ExpenseRow;
