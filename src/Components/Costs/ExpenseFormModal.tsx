import { useState } from "react";
import { View } from "react-native";
import DateField from "../Elements/DateField";
import EntryModal from "../Elements/EntryModal";
import SelectField from "../Elements/SelectField";
import TextField from "../Elements/TextField";
import ToggleRow from "../Elements/ToggleRow";
import type { Expense } from "../../Models/Expense";
import { EXPENSE_CATEGORIES, EXPENSE_REPEATS } from "../../Lib/ExpenseRules";
import { CurrencyInput, ParseCurrency, Today } from "../../Lib/Format";
import { Limits } from "../../Lib/Limits";

type Props = {
    /** The expense to edit, or null for a new one. */
    expense: Expense | null;
    onSave: (expense: Expense) => Promise<boolean>;
    onDelete: (expense: Expense) => Promise<boolean>;
    onClose: () => void;
};

/**
 * Adds or edits an expense, once or repeating.
 */
const ExpenseFormModal = ({ expense, onSave, onDelete, onClose }: Props) => {
    const [category, setCategory] = useState<string>(expense?.category ?? EXPENSE_CATEGORIES[0]);
    const [title, setTitle] = useState<string>(expense?.title ?? "");
    const [expenseDate, setExpenseDate] = useState<string>(expense?.expenseDate ?? Today());
    const [cost, setCost] = useState<string>(CurrencyInput(expense?.costCents));
    const [repeatMonths, setRepeatMonths] = useState<number | null>(expense?.repeatMonths ?? null);
    const [ends, setEnds] = useState<boolean>(Boolean(expense?.endDate));
    const [endDate, setEndDate] = useState<string>(expense?.endDate ?? Today());

    return (
        <EntryModal
            title={expense ? "Edit expense" : "Log expense"}
            noun="expense"
            onSave={() =>
                onSave({
                    id: expense?.id,
                    category,
                    title,
                    expenseDate,
                    costCents: ParseCurrency(cost),
                    repeatMonths,
                    endDate: repeatMonths && ends ? endDate : null,
                })
            }
            onDelete={expense ? () => onDelete(expense) : undefined}
            onClose={onClose}
        >
            <SelectField
                label="Category"
                value={category}
                options={EXPENSE_CATEGORIES.map((value) => ({ value, label: value }))}
                onChange={setCategory}
            />
            <TextField
                label="Description (optional)"
                value={title}
                onChange={setTitle}
                maxLength={Limits.title}
            />
            <View className="flex-row gap-3">
                <DateField
                    label={repeatMonths ? "First paid" : "Date"}
                    value={expenseDate}
                    onChange={setExpenseDate}
                    maximum={Today()}
                    className="flex-1"
                />
                <TextField
                    label="Amount"
                    value={cost}
                    onChange={setCost}
                    inputMode="decimal"
                    placeholder="0.00"
                    className="flex-1"
                />
            </View>
            <SelectField
                label="Repeats"
                value={repeatMonths}
                options={EXPENSE_REPEATS}
                onChange={setRepeatMonths}
            />
            {repeatMonths ? (
                <>
                    <ToggleRow label="Ends" value={ends} onChange={setEnds} />
                    {ends && <DateField label="End date" value={endDate} onChange={setEndDate} />}
                </>
            ) : null}
        </EntryModal>
    );
};

export default ExpenseFormModal;
